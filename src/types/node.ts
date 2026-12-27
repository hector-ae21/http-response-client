/** Part of a Node.js server response used to write an error. */
export interface NodeResponse {
    readonly headersSent: boolean;
    readonly writableEnded: boolean;
    statusCode: number;
    setHeader(name: string, value: number | string | string[]): unknown;
    removeHeader(name: string): unknown;
    getHeader?(name: string): unknown;
    statusMessage?: string;
    getHeaderNames?(): string[];
    end(body?: string): unknown;
    destroy(): unknown;
}

/** Request listener of a Node.js server. */
export type NodeListener<Request, Response> = (request: Request, response: Response) => unknown;

/** A type that TypeScript does not use to infer its parameter. */
export type Uninferred<Type> = [Type][Type extends unknown ? 0 : never];

export type { IncomingRequest } from "./request.js";
