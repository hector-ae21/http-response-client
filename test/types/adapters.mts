import { createServer } from "node:http";
import { Hono } from "hono";
import { Hono as Hono5 } from "hono5";
import fastify, { type FastifyRequest } from "fastify";
import type { INestApplication } from "@nestjs/common";
import type { ErrorHandlerOptions } from "http-response-client";
import {
    errorHandler as fastifyErrors,
    notFoundHandler as fastifyNotFound,
} from "http-response-client/fastify";
import {
    errorHandler as honoErrors,
    notFoundHandler as honoNotFound,
} from "http-response-client/hono";
import { HttpErrorFilter, HttpErrorsModule } from "http-response-client/nest";
import { errorResponse, withErrors as fetchErrors } from "http-response-client/fetch";
import { translator } from "http-response-client/i18n";
import { prismaErrors } from "http-response-client/prisma";
import { sendError, withErrors as nodeErrors } from "http-response-client/node";

const shared: ErrorHandlerOptions = { format: "classic" };

const app5 = fastify();
app5.setErrorHandler(fastifyErrors());
app5.setErrorHandler(fastifyErrors(shared));
app5.setErrorHandler(fastifyErrors({ onError: (_original, { request }) => request?.url }));
app5.setNotFoundHandler(fastifyNotFound());
app5.setErrorHandler(
    fastifyErrors<FastifyRequest>({ onError: (_original, { request }) => request?.ip }),
);

const hono4 = new Hono();
hono4.onError(honoErrors());
hono4.onError(honoErrors(shared));
hono4.onError(honoErrors({ onError: (_original, { request }) => request?.path }));
hono4.notFound(honoNotFound());
hono4.notFound(honoNotFound(shared));

const hono5 = new Hono5();
hono5.onError(honoErrors());
hono5.onError(honoErrors(shared));
hono5.onError(honoErrors({ onError: (_original, { request }) => request?.path }));
hono5.notFound(honoNotFound());
hono5.notFound(honoNotFound(shared));

export function nest(app: INestApplication): void {
    app.useGlobalFilters(new HttpErrorFilter());
    app.useGlobalFilters(new HttpErrorFilter({ onError: (_o, { request }) => request?.url }));
    HttpErrorsModule.forRoot(shared);
}

export const route = fetchErrors(
    async (request: Request, context: { params: Promise<{ id: string }> }) =>
        new Response(`${request.url} ${(await context.params).id}`),
    { onError: (_original, { request }) => request?.url },
);
export const answered: Response = errorResponse(new Error(), shared);

createServer(nodeErrors((request, response) => response.end(request.url), shared));
createServer(
    nodeErrors((_request, response) => response.end(), {
        onError: (_original, { request }) => request?.url,
    }),
);
createServer((request, response) => sendError(response, new Error(), shared, request));

const translate = translator({ es: { "404": "No encontrado" } });
app5.setErrorHandler(
    fastifyErrors({ translate, map: prismaErrors(), onError: (_o, { request }) => request?.url }),
);
hono4.onError(honoErrors({ translate, onError: (_o, { request }) => request?.path }));
createServer(
    nodeErrors((_request, response) => response.end(), {
        translate,
        onError: (_original, { request }) => request?.url,
    }),
);
