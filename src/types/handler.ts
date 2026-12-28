import type { HttpError } from "../core/http-error.js";
import type { HttpHeaders } from "./errors.js";
import type { ErrorTranslator, Translation } from "./i18n.js";
import type { Uninferred } from "./node.js";

export type { ErrorTranslator, Translation, TranslationContext } from "./i18n.js";

/** What is known about the request that failed. */
export interface ErrorContext<Request = unknown> {
    /** Request of the framework. */
    request?: Request;
}

/** Context received by a format function. */
export interface FormatContext<Request = unknown> extends ErrorContext<Request> {
    /** Whether the details of this error may be sent. */
    expose: boolean;
    /** Value given by the requestId option, when it is valid. */
    requestId?: string;
    /** Translated texts, when the translate option gave some. */
    translation?: Translation;
}

/** Response body produced by a format function. */
export interface FormattedBody {
    /** A string is sent as is, any other value is serialised as JSON. */
    body: unknown;
    /** Defaults to application/json. */
    contentType?: string;
}

/** Custom response format. */
export type ErrorFormatter<Request = unknown> = (
    error: HttpError,
    context: FormatContext<Request>,
) => FormattedBody;

/** Format of the error responses. */
export type ErrorFormat<Request = unknown> = "problem" | "classic" | ErrorFormatter<Request>;

/** Turns a thrown value into an HTTP error, or returns undefined to leave it to the next one. */
export type ErrorMapper<Request = unknown> = (
    value: unknown,
    context: ErrorContext<Request>,
) => HttpError | undefined;

/** Second argument of the onError option. */
export interface ErrorReport<Request = unknown> {
    /** Error being answered. */
    error: HttpError;
    /** Request of the framework. */
    request?: Request;
    /** Value given by the requestId option, when it is valid. */
    requestId?: string;
}

/** Options shared by every error handler. */
export interface ErrorHandlerOptions<Request = unknown> {
    /** Defaults to "problem". */
    format?: ErrorFormat<Request>;
    /** Overrides the expose rule of the errors. */
    expose?: boolean | ((error: HttpError, original: unknown) => boolean);
    /** Mappers applied, in order, before the built-in conversion. */
    map?: ErrorMapper<Request> | readonly ErrorMapper<Request>[];
    /**
     * Translates the detail and title of the responses. When set, Accept-Language is added to
     * the Vary header.
     */
    translate?: ErrorTranslator<Uninferred<Request>>;
    /**
     * Called once for each error. The response does not wait for it. The original value is passed
     * as it was thrown, and can hold personal data or credentials, such as those in the remote
     * property of an error of another service: the application removes them before logging.
     */
    onError?: (original: unknown, report: ErrorReport<Request>) => unknown;
    /**
     * Identifier of the request, sent as the requestId member of the problem document. Up to 200
     * visible ASCII characters; any other value, or a failure, leaves it out.
     */
    requestId?: (request: Request) => string | undefined;
}

/** Response of an error, ready to be written by an adapter. */
export interface RenderedError {
    /** Status code of the response. */
    status: number;
    /** Response headers, with lower-case names. */
    headers: HttpHeaders;
    /** Serialised body, null when the response has none. */
    body: string | null;
    /** Error behind the response. */
    error: HttpError;
}
