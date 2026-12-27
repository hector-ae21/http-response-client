import type { HttpErrorClass, HttpErrorInit, HttpErrorOptions } from "../types/errors.js";
import { definitions } from "./definitions.js";
import { HttpError, toInit } from "./http-error.js";

/**
 * Creates the base class of the errors of one status code, with the default name and message of
 * that status.
 *
 * @param status - A status code of the definitions table.
 * @returns The class to extend.
 */
export const errorClass = <Status extends number>(status: Status): HttpErrorClass<Status> => {
    const definition = definitions[status];

    class StatusError extends HttpError {
        static readonly status = status;

        constructor(messageOrOptions?: string | HttpErrorInit, options?: HttpErrorOptions) {
            const init = toInit(messageOrOptions, options);
            const message = init.msg !== undefined ? init.msg : init.message;
            super(status, {
                ...init,
                name: init.name !== undefined ? init.name : definition?.name,
                msg: message !== undefined ? message : definition?.message,
            });
        }
    }

    return StatusError as unknown as HttpErrorClass<Status>;
};
