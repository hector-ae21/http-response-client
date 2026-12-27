import { HttpError, isHttpError } from "../core/http-error.js";
import type { Response } from "express";

/** Express error responder of the first versions of the library. */
export default class ErrorResponseMiddleware {
    /**
     * Answers with the name and message of an error, whatever its status.
     *
     * @deprecated Use errorHandler from http-response-client/express, which hides the message of
     * the server errors.
     * @param err - The error.
     * @param res - The Express response.
     */
    public static async errorCatcher(err: Error, res: Response): Promise<void> {
        let error = new HttpError(500, { name: err.name, msg: err.message });
        if (isHttpError(err)) error = err;
        res.status(error.status).json(error.response);
    }
}
