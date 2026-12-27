import HttpErrorConfig from "../../../types/default-error-types.js";
import DefaultError from "../default-error.js";

/**
 * @class SeeOther
 * @description Error class for 303 HTTP status code. This error should be thrown when the response to the request can be found under another URI using the GET method.
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/303} for more information about the 303 HTTP status code.
 */
class SeeOther extends DefaultError {
    /**
     * @constructor
     * @param {Partial<HttpErrorConfig.KnowError>} config Optional configuration object.
     */
    constructor(config?: Partial<HttpErrorConfig.KnowError>) {
        const { msg = "The response to the request can be found under another URI using the GET method", ...restConfig } = config || {};
        super(303, { name: "SeeOther", msg, ...restConfig });
    }
}

export default SeeOther;