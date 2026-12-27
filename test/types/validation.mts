import * as z from "zod";
import * as z3 from "zod/v3";
import * as v from "valibot";
import { defineErrors, renderError, type ErrorHandlerOptions } from "http-response-client";
import {
    schemaErrors,
    validate,
    validateSync,
    validationError,
    validationIssues,
    type ValidationIssue,
} from "http-response-client/validation";
import { prismaErrors, type PrismaErrorLike } from "http-response-client/prisma";
import { translator, type Translation } from "http-response-client/i18n";

export async function outputs(input: unknown): Promise<void> {
    const fromZod = await validate(z.object({ age: z.coerce.number() }), input);
    const fromZod3 = await validate(z3.z.object({ age: z3.z.number() }), input);
    const fromValibot = validateSync(v.object({ age: v.number() }), input);
    const ages: number[] = [fromZod.age, fromZod3.age, fromValibot.age];

    // @ts-expect-error the output has no such member
    ages.push(fromZod.name);
    // @ts-expect-error the output is a number
    const text: string = fromValibot.age;
    // @ts-expect-error not a Standard Schema
    await validate({ parse: () => 1 }, input);
    // @ts-expect-error only 400 and 422
    await validate(z.string(), input, { status: 404 });
}

export const issues: ValidationIssue[] = validationIssues(new Error());
validationError([{ message: "taken", path: ["email", { key: 0 }] }], { in: "body", status: 400 });
validationError([{ message: "taken" }], { in: "cookies", code: "TAKEN", maxIssues: 1 });
// @ts-expect-error an issue needs a message
validationError([{ path: ["email"] }]);

const errors = defineErrors({
    USER_NOT_FOUND: { status: 404, message: ({ id }: { id: string }) => `No user ${id}` },
    OUT_OF_CREDIT: { status: 402, message: "Out of credit" },
});

export const typed = translator<typeof errors>(
    {
        es: {
            USER_NOT_FOUND: (params) => `No existe ${params.id.toUpperCase()}`,
            OUT_OF_CREDIT: { title: "Sin saldo", detail: () => "No queda saldo" },
            VALIDATION_FAILED: "Datos no válidos",
            "404": "No encontrado",
            500: { title: "Error" },
        },
    },
    { fallback: "en" },
);

translator<typeof errors>({
    es: {
        // @ts-expect-error not a code of the catalog
        USER_MISSING: "x",
    },
});
translator<typeof errors>({
    es: {
        // @ts-expect-error not a param of the code
        USER_NOT_FOUND: (params) => params.name,
    },
});
translator<typeof errors>({
    es: {
        // @ts-expect-error the param is a string
        USER_NOT_FOUND: ({ id }: { id: number }) => `${id}`,
    },
});

export const untyped = translator({
    es: { ANY: ({ id }) => `${id}`, TYPED: ({ id }: { id: string }) => id, "404": "x" },
});
// @ts-expect-error a text is a string or a function
translator({ es: { ANY: 1 } });

export const options: ErrorHandlerOptions<{ url: string }> = {
    translate: typed,
    map: [
        prismaErrors({
            retryAfter: 5,
            codes: { P2002: (error: PrismaErrorLike) => validationError([error]) },
        }),
        schemaErrors({ status: 400 }),
    ],
    onError: (_original, { request }) => request?.url,
};
export const own: ErrorHandlerOptions<{ url: string }> = {
    translate: (error, { request, expose }): Translation | undefined =>
        expose && request?.url ? { detail: error.message, language: "es" } : undefined,
    format: (_error, { translation }) => ({ body: translation?.detail ?? null }),
};
renderError(new Error(), options, { request: { url: "/" } });
