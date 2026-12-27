import type {
    CatalogErrorOptions,
    CatalogOptions,
    ErrorCatalog,
    ErrorDefinition,
} from "../types/catalog.js";
import type { HttpErrorInit } from "../types/errors.js";
import type { ObjectParams } from "../types/object-params.js";
import { createError } from "./create-error.js";
import { isErrorStatus, isHttpError, type HttpError } from "./http-error.js";
import { isError } from "./inspect.js";
import { isRecord } from "./record.js";

const emptyParameters = /^[^(]*\(\s*(?:\/\*[\s\S]*?\*\/\s*)*\)/;

const check = (code: string, definition: ErrorDefinition): void => {
    if (!isErrorStatus(definition?.status)) {
        throw new TypeError(`The status of ${code} must be an integer from 300 to 599`);
    }
    const { message, params } = definition;
    if (typeof message !== "string" && typeof message !== "function") {
        throw new TypeError(`The message of ${code} must be a string or a function`);
    }
    if (params !== undefined && typeof params !== "function") {
        throw new TypeError(`The params guard of ${code} must be a function`);
    }
    if (typeof message === "function" && message.length === 0) {
        if (!emptyParameters.test(Function.prototype.toString.call(message))) {
            throw new TypeError(
                `The parameter of the message of ${code} cannot have a default value`,
            );
        }
    }
};

const describe = (message: ErrorDefinition["message"], params: unknown): string | undefined => {
    if (typeof message === "string") return message;
    try {
        const text: unknown = message(params as never);
        return typeof text === "string" ? text : undefined;
    } catch {
        return undefined;
    }
};

const createEntry = (code: string, given: ErrorDefinition, options: CatalogOptions) => {
    check(code, given);
    const type =
        given.type ?? (typeof options.type === "function" ? options.type(code) : options.type);
    const definition = Object.freeze(type === undefined ? { ...given } : { ...given, type });
    const { status, message, params: guard } = definition;
    const takesParams =
        guard !== undefined || (typeof message === "function" && message.length > 0);

    const factory = (...args: unknown[]): HttpError => {
        const first = takesParams ? args[0] : undefined;
        const failure = isError(first) ? first : undefined;
        const params = failure === undefined ? first : undefined;
        const given = (takesParams ? args[1] : args[0]) ?? {};
        const extra = (isError(given) ? { cause: given } : given) as CatalogErrorOptions;
        const init: HttpErrorInit = {
            title: definition.title,
            type: definition.type,
            ...extra,
            ...(failure !== undefined && { cause: failure }),
            headers: { ...definition.headers, ...extra.headers },
            expose: extra.expose ?? true,
            code,
            params: params as HttpErrorInit["params"],
            message:
                failure !== undefined && typeof message === "function"
                    ? undefined
                    : describe(message, params),
        };
        return createError(status, init);
    };

    const is = (error: unknown): boolean => {
        try {
            if (!isHttpError(error) || error.code !== code || error.status !== status) {
                return false;
            }
            if (!takesParams) return true;
            return isRecord(error.params) && (guard === undefined || guard(error.params));
        } catch {
            return false;
        }
    };

    Object.defineProperty(factory, "name", { value: code });
    return Object.freeze(Object.assign(factory, { code, status, definition, is }));
};

/**
 * Declares the errors of an application once, for the code that throws them and the code that
 * receives them. Each entry creates an instance of the class of its status, exposed whatever
 * that status is. The params are part of the response of an exposed error, so they are public.
 * A message function that throws gives the default message of the status. An Error given where
 * the params go becomes the cause: the error has no params, and a message function is not called.
 *
 * @param definitions - Definition of each code.
 * @param options - Options of the whole catalog.
 * @returns One factory for each code.
 * @throws TypeError when a definition is not valid.
 */
export const defineErrors = <const Definitions extends Record<string, ErrorDefinition>>(
    definitions: Definitions & ObjectParams<Definitions>,
    options: CatalogOptions = {},
): ErrorCatalog<Definitions> =>
    Object.freeze(
        Object.fromEntries(
            Object.entries(definitions as Definitions).map(([code, definition]) => [
                code,
                createEntry(code, definition, options),
            ]),
        ),
    ) as unknown as ErrorCatalog<Definitions>;
