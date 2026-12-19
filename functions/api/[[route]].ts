import type { ApiBindings } from '../../api/env';
import { apiApp } from '../../api/app';

export interface PagesFunctionContext {
  request: Request;
  env: ApiBindings;
  waitUntil: (promise: Promise<unknown>) => void;
  passThroughOnException?: () => void;
}

export function onRequest(context: PagesFunctionContext): Promise<Response> | Response {
  return apiApp.fetch(context.request, context.env, {
    waitUntil: context.waitUntil.bind(context),
    passThroughOnException:
      context.passThroughOnException?.bind(context) ?? (() => {}),
    props: {},
  });
}
