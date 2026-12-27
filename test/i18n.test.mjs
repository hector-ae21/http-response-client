import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import fastify from "fastify";
import { Hono } from "hono";
import { cors } from "hono/cors";
import {
    HttpError,
    InternalServerError,
    NotFound,
    createError,
    renderError,
} from "http-response-client";
import { errorHandler as fastifyErrors } from "http-response-client/fastify";
import { errorHandler as honoErrors } from "http-response-client/hono";
import { translator } from "http-response-client/i18n";
import { sendError } from "http-response-client/node";
import { send, serve } from "./support/http.mjs";

const marker = "s3cr3t-marker-9f2c";

const translate = translator(
    {
        es: {
            USER_NOT_FOUND: ({ id }) => `No existe ${id}`,
            404: "No encontrado",
            500: { title: "Fallo", detail: (params) => `params ${params}` },
        },
        "pt-BR": { 404: "Não encontrado" },
        en: { 404: "Nothing here", 409: "Already there" },
    },
    { fallback: "en" },
);

const request = (language) => ({ headers: { "accept-language": language } });

const render = (error, language, options = {}) =>
    renderError(error, { translate, ...options }, { request: request(language) });

const languageOf = (header) => render(new NotFound(), header).headers["content-language"];

describe("language negotiation", () => {
    const expected = [
        ["es", "es"],
        ["ES-mx", "es"],
        ["es-Latn-MX", "es"],
        ["pt-br", "pt-BR"],
        ["pt", "en"],
        ["es;q=0.5, pt-BR;q=0.8", "pt-BR"],
        ["es;q=0, pt-BR", "pt-BR"],
        ["es;q=0, *", "en"],
        ["*", "en"],
        ["de, *;q=0.1", "en"],
        ["de", "en"],
        ["", "en"],
        [undefined, "en"],
        [";;;,,,q=", "en"],
        ["es;q=2, pt-BR;q=0.1", "pt-BR"],
        ["es;q=abc", "en"],
    ];

    test("follows the quality values", () => {
        for (const [header, language] of expected) {
            assert.equal(languageOf(header), language, String(header));
        }
    });

    test("is fast with a hostile header", () => {
        const headers = [
            "a-".repeat(500_000) + "!",
            "es,".repeat(300_000),
            "a".repeat(1_000_000),
            ` ;q=${"0".repeat(1_000_000)}`,
        ];
        const started = performance.now();

        for (const header of headers) assert.ok(languageOf(header));

        assert.ok(performance.now() - started < 1000);
    });

    test("reads every kind of request", () => {
        const requests = [
            request("es"),
            { headers: { "accept-language": ["es"] } },
            new Request("http://localhost", { headers: { "accept-language": "es" } }),
            { header: (name) => (name === "accept-language" ? "es" : undefined) },
        ];

        for (const incoming of requests) {
            const rendered = renderError(new NotFound(), { translate }, { request: incoming });
            assert.equal(rendered.headers["content-language"], "es");
        }
    });
});

describe("translation", () => {
    const user = new HttpError(404, "User 42 does not exist", {
        code: "USER_NOT_FOUND",
        params: { id: "42" },
    });

    test("looks up the code before the status, then the fallback language", () => {
        assert.equal(JSON.parse(render(user, "es").body).detail, "No existe 42");
        assert.equal(JSON.parse(render(new NotFound("x"), "es").body).detail, "No encontrado");

        const rendered = render(createError(409, "taken"), "es");
        assert.equal(JSON.parse(rendered.body).detail, "Already there");
        assert.equal(rendered.headers["content-language"], "en");
    });

    test("keeps the text without a translation", () => {
        const rendered = render(createError(403, "not yours"), "es");

        assert.equal(JSON.parse(rendered.body).detail, "not yours");
        assert.equal(rendered.headers["content-language"], undefined);
        assert.equal(rendered.headers.vary, "Accept-Language");
    });

    test("gives nothing of a hidden error to the functions", () => {
        const received = [];
        const spy = (error, context) => {
            received.push(error);
            return translate(error, context);
        };
        const hidden = new InternalServerError(marker, {
            code: "USER_NOT_FOUND",
            params: { id: marker },
            details: marker,
        });

        const rendered = renderError(hidden, { translate: spy }, { request: request("es") });

        assert.equal(received[0].status, 500);
        assert.equal(received[0].code, undefined);
        assert.equal(received[0].params, undefined);
        assert.ok(!received[0].message.includes(marker));
        assert.deepEqual(JSON.parse(rendered.body), {
            type: "about:blank",
            title: "Fallo",
            status: 500,
            detail: "params undefined",
            code: "USER_NOT_FOUND",
        });
    });

    test("translates what the expose option shows", () => {
        const hidden = new InternalServerError("x", { params: "shown" });
        const rendered = render(hidden, "es", { expose: true });

        assert.equal(JSON.parse(rendered.body).detail, "params shown");
    });

    test("falls back when a function fails", () => {
        const failures = [
            () => {
                throw new Error(marker);
            },
            () => 5,
            async () => {
                throw new Error(marker);
            },
        ];

        for (const failure of failures) {
            for (const option of [translator({ es: { 404: failure } }), failure]) {
                const rendered = renderError(
                    new NotFound("original"),
                    { translate: option },
                    { request: request("es") },
                );
                assert.equal(rendered.status, 404);
                assert.equal(JSON.parse(rendered.body).detail, "original");
                assert.equal(rendered.headers["content-language"], undefined);
            }
        }
    });

    test("does not send a language that cannot be a header", () => {
        const option = () => ({ detail: "x", language: "es\r\nx: y" });
        const rendered = renderError(new NotFound("original"), { translate: option });

        assert.equal(rendered.headers["content-language"], undefined);
        assert.equal(JSON.parse(rendered.body).detail, "original");
    });

    test("works in the classic format", () => {
        const rendered = render(new NotFound("x"), "es", { format: "classic" });

        assert.deepEqual(JSON.parse(rendered.body), {
            name: "NotFound",
            message: "No encontrado",
        });
    });

    test("gives the texts to a custom format", () => {
        const format = (_error, { translation }) => ({ body: translation });
        const rendered = render(new NotFound("x"), "es", { format });

        assert.deepEqual(JSON.parse(rendered.body), { detail: "No encontrado", language: "es" });
    });

    test("adds to the Vary of the error once", () => {
        const error = new NotFound({ headers: { vary: "Origin, accept-language" } });

        assert.equal(render(error, "es").headers.vary, "Origin, accept-language");
        assert.equal(render(new NotFound({ headers: { vary: "*" } }), "es").headers.vary, "*");
    });
});

describe("Vary already set on a response", () => {
    test("is kept by node:http", async () => {
        const server = await serve(
            createServer((incoming, response) => {
                response.setHeader("vary", ["Origin", "Accept-Encoding"]);
                sendError(response, new NotFound(), { translate }, incoming);
            }),
        );
        try {
            const { headers } = await send(server.port, "/");

            assert.equal(headers.vary, "Origin, Accept-Encoding, Accept-Language");
        } finally {
            await server.close();
        }
    });

    test("is kept by Fastify, set on the reply or on the response", async () => {
        const app = fastify();
        app.setErrorHandler(fastifyErrors({ translate }));
        app.get("/reply", (_request, reply) => {
            reply.header("vary", "Origin");
            throw new NotFound();
        });
        app.get("/raw", (_request, reply) => {
            reply.raw.setHeader("vary", "Origin");
            throw new NotFound();
        });

        for (const url of ["/reply", "/raw"]) {
            const response = await app.inject({ url, headers: { "accept-language": "es" } });

            assert.equal(response.headers.vary, "Origin, Accept-Language", url);
            assert.equal(response.headers["content-language"], "es");
        }
        await app.close();
    });

    test("is kept by Hono with cors, before and after the response", async () => {
        const app = new Hono();
        app.use(cors({ origin: (origin) => origin }));
        app.use("/late", async (context, next) => {
            await next();
            throw new NotFound();
        });
        app.get("/late", (context) => context.body("done"));
        app.get("/now", () => {
            throw new NotFound();
        });
        app.onError(honoErrors({ translate }));

        for (const path of ["/now", "/late"]) {
            const response = await app.request(path, {
                headers: { "accept-language": "es", origin: "https://example.com" },
            });

            const vary = response.headers.get("vary").split(", ").sort();
            assert.deepEqual(vary, ["Accept-Language", "Origin"], path);
            assert.equal(response.headers.get("content-language"), "es");
        }
    });
});
