"""Compile and link the programs of a json file ([{vert, frag}]) with this machine's OpenGL driver, in a hidden window (Windows). See glsl-check.mjs."""
import ctypes as c, json, sys
from ctypes import wintypes as w
u, g, gl = c.WinDLL('user32'), c.WinDLL('gdi32'), c.WinDLL('opengl32')
class PFD(c.Structure):
    _fields_ = [('nSize', w.WORD), ('nVersion', w.WORD), ('dwFlags', w.DWORD), ('t', c.c_ubyte * 28)]
u.CreateWindowExW.restype = w.HWND
u.CreateWindowExW.argtypes = [w.DWORD, w.LPCWSTR, w.LPCWSTR, w.DWORD] + [c.c_int] * 4 + [w.HWND, w.HMENU, w.HINSTANCE, w.LPVOID]
u.GetDC.restype, u.GetDC.argtypes = w.HDC, [w.HWND]
g.ChoosePixelFormat.argtypes, g.SetPixelFormat.argtypes = [w.HDC, c.POINTER(PFD)], [w.HDC, c.c_int, c.POINTER(PFD)]
gl.wglCreateContext.restype, gl.wglCreateContext.argtypes = c.c_void_p, [w.HDC]
gl.wglMakeCurrent.argtypes = [w.HDC, c.c_void_p]
gl.wglGetProcAddress.restype, gl.wglGetProcAddress.argtypes = c.c_void_p, [c.c_char_p]
gl.glGetString.restype = c.c_char_p
win = u.CreateWindowExW(0, 'STATIC', 'glsl', 0, 0, 0, 8, 8, None, None, None, None)   # never shown
dc = u.GetDC(win)
p = PFD(c.sizeof(PFD), 1, 0x25)
p.t[1] = 32
g.SetPixelFormat(dc, g.ChoosePixelFormat(dc, c.byref(p)), c.byref(p))
ctx = gl.wglCreateContext(dc)
if not ctx or not gl.wglMakeCurrent(dc, ctx): sys.exit('no OpenGL context')
def fn(name, res, *args):
    a = gl.wglGetProcAddress(name.encode())
    if not a: sys.exit('the driver has no ' + name)
    return c.WINFUNCTYPE(res, *args)(a)
I, U, P = c.c_int, c.c_uint, c.c_void_p
create, source, comp = fn('glCreateShader', U, U), fn('glShaderSource', None, U, I, c.POINTER(c.c_char_p), P), fn('glCompileShader', None, U)
siv, slog = fn('glGetShaderiv', None, U, U, c.POINTER(I)), fn('glGetShaderInfoLog', None, U, I, P, c.c_char_p)
prog, att, link = fn('glCreateProgram', U), fn('glAttachShader', None, U, U), fn('glLinkProgram', None, U)
piv, plog = fn('glGetProgramiv', None, U, U, c.POINTER(I)), fn('glGetProgramInfoLog', None, U, I, P, c.c_char_p)
print(gl.glGetString(0x1F01).decode())
bad = 0
for n, pr in enumerate(json.load(open(sys.argv[1], encoding='utf8'))):
    h = prog()
    for kind, src in ((0x8B31, pr['vert']), (0x8B30, pr['frag'])):
        s, ok, buf = create(kind), I(), c.create_string_buffer(4000)
        source(s, 1, c.byref(c.c_char_p(src.encode())), None)
        comp(s)
        siv(s, 0x8B81, c.byref(ok))
        if not ok.value:
            bad += 1
            slog(s, 4000, None, buf)
            print('program %d %s DOES NOT COMPILE\n%s' % (n, 'vertex' if kind == 0x8B31 else 'fragment', buf.value.decode()[:1500]))
        att(h, s)
    link(h)
    ok, buf = I(), c.create_string_buffer(4000)
    piv(h, 0x8B82, c.byref(ok))
    if not ok.value:
        bad += 1
        plog(h, 4000, None, buf)
        print('program %d DOES NOT LINK\n%s' % (n, buf.value.decode()[:800]))
print('all compile and link' if not bad else '%d failures' % bad)
sys.exit(1 if bad else 0)
