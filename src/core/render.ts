import type { ErrorConversion } from "../types/conversion.js";
import type {
    ErrorContext,
    ErrorFormat,
    ErrorHandlerOptions,
    RenderedError,
    Translation,
} from "../types/handler.js";
import { createError } from "./create-error.js";
import { definitions, isBodiless, unexpectedMessage, unexpectedName } from "./definitions.js";
import { mergeVary, safeHeaders } from "./headers.js";
import { isErrorStatus, isHttpError, type HttpError } from "./http-error.js";
import { toProblem } from "./problem.js";
import { isRecord } from "./record.js";
import { isRequestId } from "./request-id.js";
import { InternalServerError } from "./server-errors.js";
import { toHttpError } from "./to-http-error.js";

const json = "application/json";
const headerText = /^[\t\x20-\x7e]+$/;
const languageTag = /^[a-z]{1,8}(-[a-z0-9]{1,8})*$/i;

const muteRejection = (value: unknown): boolean => {
    const thenable = value as PromiseLike<unknown> | null | undefined;
    if (typeof thenable?.then !== "function") return false;
    thenable.then(undefined, () => undefined);
    return true;
};

const synchronous = <Value>(value: Value): Value => {
    if (muteRejection(value)) throw new TypeError("map and format must be synchronous");
    return value;
};

/**
 * Applies the map option, then the conversion of the adapter and then the built-in one. A mapper
 * or a conversion that fails gives a hidden 500 whose cause is the failure.
 *
 * @param value - The thrown value.
 * @param options - Handler options.
 * @param context - Request context.
 * @param convert - Conversion of the errors of one framework.
 * @returns The error to answer with.
 */
export const resolveError = <Request>(
    value: unknown,
    options: ErrorHandlerOptions<Request>,
    context: ErrorContext<Request>,
    convert?: ErrorConversion,
): HttpError => {
    try {
        for (const map of [options.map ?? []].flat()) {
            const mapped = synchronous(map(value, context));
            if (isHttpError(mapped)) return toHttpError(mapped);
        }
        const converted = isHttpError(value) ? undefined : convert?.(value);
        if (converted) return converted;
    } catch (failure) {
        return new InternalServerError({ cause: failure });
    }
    return toHttpError(value);
};

const readRequestId = <Request>(
    options: ErrorHandlerOptions<Request>,
    context: ErrorContext<Request>,
): string | undefined => {
    try {
        const id: unknown = options.requestId?.(context.request as Request);
        if (muteRejection(id)) return undefined;
        return isRequestId(id) ? id : undefined;
    } catch {
        return undefined;
    }
};

const notify = <Request>(
    original: unknown,
    error: HttpError,
    options: ErrorHandlerOptions<Request>,
    context: ErrorContext<Request>,
    requestId: string | undefined,
): void => {
    try {
        const report = { error, request: context.request, ...(requestId && { requestId }) };
        muteRejection(options.onError?.(original, report));
    } catch {
        return;
    }
};

/**
 * Calls the onError option without waiting for it and without letting it fail.
 *
 * @param original - The thrown value.
 * @param error - The error being answered.
 * @param options - Handler options.
 * @param context - Request context.
 */
export const reportError = <Request>(
    original: unknown,
    error: HttpError,
    options: ErrorHandlerOptions<Request>,
    context: ErrorContext<Request>,
): void => notify(original, error, options, context, readRequestId(options, context));

const isExposed = <Request>(
    error: HttpError,
    original: unknown,
    expose: ErrorHandlerOptions<Request>["expose"],
): boolean => {
    if (typeof expose !== "function") return expose ?? error.expose;
    try {
        return expose(error, original) === true;
    } catch {
        return false;
    }
};

const translationOf = <Request>(
    error: HttpError,
    status: number,
    expose: boolean,
    context: ErrorContext<Request>,
    translate: ErrorHandlerOptions<Request>["translate"],
): Translation | undefined => {
    if (!translate) return undefined;
    try {
        const shown = expose ? error : createError(status);
        const result: unknown = translate(shown, { ...context, expose });
        if (muteRejection(result) || !isRecord(result)) return undefined;
        const { detail, title, language } = result;
        if (typeof language !== "string" || !languageTag.test(language)) return undefined;
        const translation: Translation = { language };
        if (typeof detail === "string" && detail !== "") translation.detail = detail;
        if (typeof title === "string" && title !== "") translation.title = title;
        return (translation.detail ?? translation.title) ? translation : undefined;
    } catch {
        return undefined;
    }
};

const write = <Request>(
    error: HttpError,
    expose: boolean,
    format: ErrorFormat<Request>,
    context: ErrorContext<Request>,
    requestId: string | undefined,
    translate: ErrorHandlerOptions<Request>["translate"],
): Omit<RenderedError, "error"> => {
    const status = isErrorStatus(error.status) ? error.status : 500;
    const headers = safeHeaders(error.headers);
    if (translate) headers.vary = mergeVary(headers.vary, "Accept-Language");
    if (isBodiless(status)) return { status, headers, body: null };
    const translation = translationOf(error, status, expose, context, translate);
    if (translation) headers["content-language"] = translation.language;

    let body: string | null;
    let contentType = json;
    if (typeof format === "function") {
        const formatted = synchronous(
            format(error, {
                ...context,
                expose,
                ...(requestId && { requestId }),
                ...(translation && { translation }),
            }),
        );
        const content = formatted.body;
        body =
            typeof content === "string"
                ? content
                : content === null
                  ? null
                  : (JSON.stringify(content) ?? null);
        if (formatted.contentType && headerText.test(formatted.contentType)) {
            contentType = formatted.contentType;
        }
    } else if (format === "classic") {
        const definition = definitions[status];
        const shown = expose
            ? { name: error.name, message: error.message }
            : {
                  name: definition?.name ?? unexpectedName,
                  message: definition?.message ?? unexpectedMessage,
              };
        body = JSON.stringify({ ...shown, message: translation?.detail ?? shown.message });
    } else {
        const problem = toProblem(error, { expose });
        if (translation?.title !== undefined) problem.title = translation.title;
        if (translation?.detail !== undefined) problem.detail = translation.detail;
        body = JSON.stringify({ ...problem, requestId });
        contentType = "application/problem+json";
    }

    if (body !== null) headers["content-type"] = contentType;
    return { status, headers, body };
};

/**
 * Builds the response of a thrown value for an adapter that converts the errors of its framework.
 * It does not throw: a map, conversion or format that fails gives a generic 500.
 *
 * @param value - The thrown value.
 * @param options - Handler options.
 * @param context - Request context.
 * @param convert - Conversion of the errors of one framework, applied after the map option.
 * @returns Status, headers, body and the error behind them.
 */
export const renderWith = <Request = unknown>(
    value: unknown,
    options: ErrorHandlerOptions<Request>,
    context: ErrorContext<Request>,
    convert?: ErrorConversion,
): RenderedError => {
    let error = resolveError(value, options, context, convert);
    const requestId = readRequestId(options, context);
    let response: Omit<RenderedError, "error">;
    try {
        const expose = isExposed(error, value, options.expose);
        const format = options.format ?? "problem";
        response = write(error, expose, format, context, requestId, options.translate);
    } catch (failure) {
        error = new InternalServerError({ cause: failure });
        const fallback = options.format === "classic" ? "classic" : "problem";
        response = write(error, false, fallback, context, requestId, options.translate);
    }
    notify(value, error, options, context, requestId);
    return { ...response, error };
};

/**
 * Builds the response of a thrown value: the single implementation behind every adapter. It does
 * not throw: a map or format option that fails gives a generic 500.
 *
 * @param value - The thrown value.
 * @param options - Handler options.
 * @param context - Request context.
 * @returns Status, headers, body and the error behind them.
 */
export const renderError = <Request = unknown>(
    value: unknown,
    options: ErrorHandlerOptions<Request> = {},
    context: ErrorContext<Request> = {},
): RenderedError => renderWith(value, options, context);
