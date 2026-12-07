// The Worker's entry point: everything is in handler.js so that node tests can run it. No logging of requests, on purpose.
import { handle } from './handler.js';

export default {
  fetch: (request, env) => handle(request, env),
};
