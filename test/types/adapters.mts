import { createServer } from "node:http";
import { Hono } from "hono";
import { Hono as Hono5 } from "hono5";
import fastify, { type FastifyRequest } from "fastify";
import type { INestApplication } from "@nestjs/common";
import Koa from "koa";
import Hapi from "@hapi/hapi";
import { H3, createError as h3Error, defineEventHandler, type H3Event } from "h3";
import { Elysia } from "elysia";
import type { APIGatewayProxyHandler, APIGatewayProxyHandlerV2, ALBHandler } from "aws-lambda";
import { defineErrors, type ErrorHandlerOptions } from "http-response-client";
import {
    errorHandler as koaErrors,
    notFoundHandler as koaNotFound,
} from "http-response-client/koa";
import { errorHandler as hapiErrors, httpErrors } from "http-response-client/hapi";
import { errorHandler as h3Errors, withErrors as h3With } from "http-response-client/h3";
import { errorHandler as elysiaErrors } from "http-response-client/elysia";
import { withErrors as kitErrors } from "http-response-client/sveltekit";
import { withErrors as lambdaErrors } from "http-response-client/lambda";
import { components, errorResponses, problemSchema } from "http-response-client/openapi";
import { assertProblem } from "http-response-client/testing";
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

const koa = new Koa();
koa.use(koaErrors());
koa.use(koaErrors(shared));
koa.use(koaErrors({ onError: (_original, { request }) => request?.url }));
koa.use(koaErrors<Koa.Request>({ requestId: (request) => request.get("x-request-id") }));
koa.use(koaNotFound());
koa.use(koaErrors({ translate }));

export const translatedRoutes = [
    new H3({ onError: h3Errors({ translate }) }),
    new Elysia().onError(elysiaErrors({ translate })),
    kitErrors(async (event: { request: Request; url: URL }) => Response.json(event.url), {
        translate,
    }),
    lambdaErrors(async () => ({ statusCode: 200 }), { translate }),
];

export async function hapi(): Promise<void> {
    const server = Hapi.server();
    server.ext("onPreResponse", hapiErrors());
    server.ext("onPreResponse", hapiErrors({ onError: (_o, { request }) => request?.path }));
    server.ext(
        "onPreResponse",
        hapiErrors<Hapi.Request>({ requestId: (request) => request.info.id }),
    );
    await server.register(httpErrors);
    await server.register({ plugin: httpErrors, options: shared });
}

export const h3 = new H3({ onError: h3Errors() });
export const h3Shared = new H3({ onError: h3Errors(shared) });
export const h3Logged = new H3({
    onError: h3Errors({ onError: (_original, { request }) => request?.path }),
});
export const h3Wrapped = defineEventHandler(h3With((event: H3Event) => event.url.pathname, shared));
export const h3Thrown = h3Error;

export const elysia = new Elysia()
    .onError(elysiaErrors())
    .onError(elysiaErrors(shared))
    .onError(elysiaErrors({ onError: (_original, { request }) => request?.url }));

export const kit = kitErrors(async (event: { request: Request; url: URL; id: string }) =>
    Response.json(event.id),
);
export const kitResponse: Promise<Response> = kit({
    request: new Request("http://localhost"),
    url: new URL("http://localhost"),
    id: "1",
});

export const rest: APIGatewayProxyHandler = lambdaErrors(async (event) => ({
    statusCode: 200,
    body: event.path,
}));
export const http: APIGatewayProxyHandlerV2 = lambdaErrors(async (event) => ({
    statusCode: 200,
    body: event.rawPath,
}));
export const balancer: ALBHandler = lambdaErrors(
    async (event) => ({ statusCode: 200, body: event.path }),
    { requestId: (event) => event.headers?.["x-amzn-trace-id"] },
);

const catalog = defineErrors({
    MISSING: { status: 404, message: ({ id }: { id: string }) => `No ${id}` },
    DENIED: { status: 403, message: "Denied" },
});
export const documented = [
    errorResponses(catalog),
    errorResponses([catalog.MISSING, catalog.DENIED], { ref: true, version: "3.0" }),
    components(),
    problemSchema({ version: "3.1" }),
];

export async function asserted(response: Response): Promise<string> {
    const missing = await assertProblem(response, catalog.MISSING);
    await assertProblem(response, 404);
    await assertProblem(response, { status: 404, code: "MISSING" });
    return missing.params.id;
}
