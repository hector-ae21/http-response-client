import type { HttpErrorClass, HttpErrorInit, HttpErrorOptions } from "../types/errors.js";
import * as client from "./client-errors.js";
import { HttpError, toInit } from "./http-error.js";
import * as redirects from "./redirect-errors.js";
import * as server from "./server-errors.js";

const classes = new Map<number, HttpErrorClass>(
    [client, redirects, server]
        .flatMap((family): HttpErrorClass[] => Object.values(family))
        .map((ErrorClass) => [ErrorClass.status, ErrorClass]),
);

/**
 * Creates the error of a status code.
 *
 * @param status - Status code. A value outside 300 to 599 becomes 500.
 * @param message - Error message.
 * @param options - Error options.
 * @returns An instance of the class of the status, or an HttpError when there is none.
 */
export function createError(
    status: number,
    message?: string,
    options?: HttpErrorOptions,
): HttpError;
/**
 * Creates the error of a status code.
 *
 * @param status - Status code. A value outside 300 to 599 becomes 500.
 * @param options - Error options, message included.
 * @returns An instance of the class of the status, or an HttpError when there is none.
 */
export function createError(status: number, options?: HttpErrorInit): HttpError;
export function createError(
    status: number,
    messageOrOptions?: string | HttpErrorInit,
    options?: HttpErrorOptions,
): HttpError {
    const init = toInit(messageOrOptions, options);
    const ErrorClass = classes.get(status);
    return ErrorClass ? new ErrorClass(init) : new HttpError(status, init);
}
