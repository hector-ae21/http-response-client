import HttpErrorConfig from "../../../types/default-error-types.js";
import DefaultError from "../default-error.js";

/**
 * @class HttpVersionNotSupported
 * @description Error class for 505 HTTP status code. This error should be thrown when the server does not support the HTTP protocol version used in the request.
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/505} for more information about the 505 HTTP status code.
 */
class HttpVersionNotSupported extends DefaultError {
    /**
     * @constructor
     * @param {Partial<HttpErrorConfig.KnowError>} config Optional configuration object.
     */
    constructor(config?: Partial<HttpErrorConfig.KnowError>) {
        const { msg = "The server does not support the HTTP protocol version used in the request", ...restConfig } = config || {};
        super(505, { name: "HttpVersionNotSupported", msg, ...restConfig });
    }
}

export default HttpVersionNotSupported;