import { createError } from "../core/create-error.js";
import { isError, isPlainObject } from "../core/inspect.js";
import { isRecord } from "../core/record.js";
import type { ErrorConversion } from "../types/conversion.js";
import type { PrismaErrorLike, PrismaErrorsOptions } from "../types/prisma.js";

export type { ErrorConversion } from "../types/conversion.js";
export type * from "../types/prisma.js";

type Mapping = readonly [status: number, code: string, message: string];

const notFound: Mapping = [404, "RECORD_NOT_FOUND", "The record was not found"];
const invalid: Mapping = [400, "INVALID_VALUE", "A value is not valid"];
const unavailable: Mapping = [503, "DATABASE_UNAVAILABLE", "The database is not available"];

const mappings = new Map<string, Mapping>([
    ["P2001", notFound],
    ["P2015", notFound],
    ["P2018", notFound],
    ["P2025", notFound],
    ["P2002", [409, "UNIQUE_CONSTRAINT", "A record with the same value already exists"]],
    ["P2003", [409, "FOREIGN_KEY_CONSTRAINT", "The operation conflicts with a related record"]],
    ["P2014", [409, "RELATION_CONSTRAINT", "The operation would break a required relation"]],
    ["P2034", [409, "WRITE_CONFLICT", "The operation conflicted with another one, try again"]],
    ["P2000", invalid],
    ["P2006", invalid],
    ["P2011", invalid],
    ["P2012", invalid],
    ["P2019", invalid],
    ["P2020", invalid],
    ["P1001", unavailable],
    ["P1002", unavailable],
    ["P1008", unavailable],
    ["P1017", unavailable],
    ["P2024", unavailable],
    ["P2037", unavailable],
]);

const prismaCode = /^P\d{4}$/;

/**
 * Mapper for the errors of Prisma Client. Known codes become 400, 404, 409 or 503 errors with an
 * application code, and a client that cannot start becomes a 503. Nothing of the database is put
 * in the error, whose cause is the original. Other errors of Prisma are left unmapped, so they
 * are answered as a hidden 500. A plain object, such as parsed JSON, is not taken for one of them.
 *
 * @param options - Retry-After of the 503 errors and errors of particular codes.
 * @returns A function for the map option.
 */
export const prismaErrors =
    (options: PrismaErrorsOptions = {}): ErrorConversion =>
    (value) => {
        if (!isRecord(value) || (!isError(value) && isPlainObject(value))) return undefined;
        if (typeof value.clientVersion !== "string") return undefined;
        const starting = value.name === "PrismaClientInitializationError";
        const found = value.code ?? (starting ? value.errorCode : undefined);
        const code = typeof found === "string" && prismaCode.test(found) ? found : undefined;

        if (code !== undefined && options.codes && Object.hasOwn(options.codes, code)) {
            const own = options.codes[code](value as unknown as PrismaErrorLike);
            if (own) return own;
        }

        const mapping = starting ? unavailable : mappings.get(code ?? "");
        if (!mapping) return undefined;
        const [status, applicationCode, message] = mapping;
        return createError(status, {
            message,
            code: applicationCode,
            cause: value,
            retryAfter: status === 503 ? options.retryAfter : undefined,
        });
    };
