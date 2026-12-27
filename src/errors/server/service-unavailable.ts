import HttpErrorConfig from "../../../types/default-error-types.js";
import DefaultError from "../default-error.js";

/**
 * @class ServiceUnavailable
 * @description Error class for 503 HTTP status code. This error should be thrown when the server is temporarily unable to handle the request because of overload or maintenance.
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/503} for more information about the 503 HTTP status code.
 */
class ServiceUnavailable extends DefaultError {
    /**
     * @constructor
     * @param {Partial<HttpErrorConfig.KnowError>} config Optional configuration object.
     */
    constructor(config?: Partial<HttpErrorConfig.KnowError>) {
        const { msg = "The server is temporarily unable to handle the request because of overload or maintenance", ...restConfig } = config || {};
        super(503, { name: "ServiceUnavailable", msg, ...restConfig });
    }
}

export default ServiceUnavailable;