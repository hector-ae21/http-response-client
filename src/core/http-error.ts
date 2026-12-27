import type { RemoteResponse } from "../types/client.js";
import type {
    ErrorBody,
    ErrorObject,
    HttpErrorInit,
    HttpErrorOptions,
    HttpHeaders,
    ProblemDocument,
} from "../types/errors.js";
import { unexpectedMessage, unexpectedName } from "./definitions.js";
import { buildHeaders } from "./headers.js";
import { toProblem } from "./problem.js";

const brand = Symbol.for("http-response-client.error");

type StackCapture = {
    captureStackTrace?: (target: object, constructor: unknown) => void;
};

/**
 * Turns the two call forms of an error into a single set of options.
 *
 * @param messageOrOptions - Message, or options that may carry it.
 * @param options - Options that follow a message.
 * @returns The options, with the message in msg when it came as an argument.
 */
export const toInit = (
    messageOrOptions?: string | HttpErrorInit,
    options?: HttpErrorOptions,
): HttpErrorInit => {
    if (typeof messageOrOptions === "object" && messageOrOptions !== null) return messageOrOptions;
    if (messageOrOptions === undefined || messageOrOptions === null) return { ...options };
    return { ...options, msg: messageOrOptions };
};

/**
 * Tells whether a status code can be used by an error.
 *
 * @param status - Value to check.
 * @returns True for an integer from 300 to 599.
 */
export const isErrorStatus = (status: unknown): status is number =>
    Number.isInteger(status) && (status as number) >= 300 && (status as number) <= 599;

/** Error that describes an HTTP response. Base class of every error of the library. */
export class HttpError extends Error {
    static {
        Object.defineProperty(this.prototype, brand, { value: true });
    }

    /** Status code of the response. */
    readonly status: number;
    /** Same value as status. */
    readonly statusCode: number;
    /** Application code. */
    readonly code?: string;
    /** Extra information, sent only when the error is exposed. */
    readonly details?: unknown;
    /** Response headers, with lower-case names. */
    readonly headers: HttpHeaders;
    /** Whether the message, details and extensions are sent. */
    readonly expose: boolean;
    /** Problem type URI. */
    readonly type?: string;
    /** Problem title. */
    readonly title?: string;
    /** Problem instance URI. */
    readonly instance?: string;
    /** Additional problem members. */
    readonly extensions?: Record<string, unknown>;
    /** Values that describe this occurrence, sent only when the error is exposed. */
    readonly params?: unknown;
    /** Response of another service that the error was read from. Not enumerable. */
    declare readonly remote?: RemoteResponse;

    /**
     * @param status - Status code. A value outside 300 to 599 becomes 500.
     * @param message - Error message.
     * @param options - Error options.
     */
    constructor(status?: number, message?: string, options?: HttpErrorOptions);
    /**
     * @param status - Status code. A value outside 300 to 599 becomes 500.
     * @param options - Error options, message included.
     */
    constructor(status?: number, options?: HttpErrorInit);
    constructor(
        status: number = 500,
        messageOrOptions?: string | HttpErrorInit,
        options?: HttpErrorOptions,
    ) {
        const init = toInit(messageOrOptions, options);
        const message = init.msg !== undefined ? init.msg : init.message;
        super(
            message !== undefined ? message : unexpectedMessage,
            init.cause === undefined ? undefined : { cause: init.cause },
        );
        Object.defineProperty(this, "name", {
            value: init.name !== undefined ? init.name : unexpectedName,
            writable: true,
            configurable: true,
        });
        (Error as StackCapture).captureStackTrace?.(this, new.target);
        this.status = isErrorStatus(status) ? status : 500;
        this.statusCode = this.status;
        this.code = init.code;
        this.details = init.details;
        this.headers = buildHeaders(init);
        this.expose = init.expose ?? this.status < 500;
        this.type = init.type;
        this.title = init.title;
        this.instance = init.instance;
        this.extensions = init.extensions;
        this.params = init.params;
    }

    /** Name and message of the error, whether it is exposed or not. */
    get response(): ErrorBody {
        return { name: this.name, message: this.message };
    }

    /**
     * @returns Status, name and message of the error, whether it is exposed or not.
     */
    toObject(): ErrorObject {
        return { status: this.status, res: this.response };
    }

    /**
     * @returns The public problem document of the error.
     */
    toJSON(): ProblemDocument {
        return toProblem(this);
    }
}

/**
 * Tells whether a value is an error of this library, from any copy of it.
 *
 * @param value - Value to check.
 * @returns True for an HttpError.
 */
export const isHttpError = (value: unknown): value is HttpError => {
    try {
        return (
            typeof value === "object" &&
            value !== null &&
            (value as { [brand]?: unknown })[brand] === true
        );
    } catch {
        return false;
    }
};
