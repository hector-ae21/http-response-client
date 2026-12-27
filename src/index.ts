import * as client from "./errors/client/index.js";
import * as redirects from "./errors/redirects/index.js";
import * as server from "./errors/server/index.js";
import { isHttpError, createError } from "./errors/index.js";
import ErrorResponseMiddleware from "./middlewares/error-response-middleware.js";

export default {
    errors: {
        ...client,
        ...redirects,
        ...server,
    },
    isHttpError,
    createError,
    middlewares: {
        errorCatcher: ErrorResponseMiddleware.errorCatcher,
    }
};
