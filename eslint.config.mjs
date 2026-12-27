// What the linter holds the code to (PT-083 K5). tests/code-health.test.js runs it over src; "npm run lint" also takes the tools and the tests
// (they run in Node and hand code to a page, so they know the names of both).
import js from '@eslint/js';
import globals from 'globals';

const SHARED = {
  'no-undef': 'error',
  'no-redeclare': ['error', { builtinGlobals: false }], // (a file may say again which names of the page it uses)
  'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_', ignoreRestSiblings: true }],
  'no-empty': ['error', { allowEmptyCatch: true }],
  'no-constant-condition': ['error', { checkLoops: false }],
  'no-cond-assign': 'off',
  'no-prototype-builtins': 'off',
  'no-fallthrough': 'error',
  'no-shadow-restricted-names': 'error',
  'no-useless-escape': 'off',
  'no-sparse-arrays': 'off',
  'no-useless-assignment': 'off',
  'preserve-caught-error': 'off',
};

export default [
  { ignores: ['dist/**', 'node_modules/**', 'tools/desktop/**', 'attack/**', 'review/**', '.claude/worktrees/**'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser, ...globals.es2024, process: 'readonly' } },
    rules: SHARED,
  },
  {
    ignores: ['src/**'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.node, ...globals.browser } },
    rules: SHARED,
  },
  // a level's drawing names its places whether or not a later line uses the name
  { files: ['maps-src/**', 'maps-dev/**'], rules: { 'no-unused-vars': 'off' } },
];
