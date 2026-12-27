import type { IncomingRequest } from "./request.js";

/** Part of an Express or Fastify request given to the options by default. */
export interface NestRequestLike extends IncomingRequest {
    method: string;
    url: string;
}
