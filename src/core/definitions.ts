import type { HttpErrorDefinition } from "../types/definitions.js";

/** Message of an error that has no other one. */
export const unexpectedMessage = "An unexpected error occurred";

/** Name of an error that has no other one. */
export const unexpectedName = "HttpError";

/**
 * Tells whether the response of a status code has no body: any 1xx, 204, 205 and 304.
 *
 * @param status - Status code of the response.
 * @returns True when no body is sent with it.
 */
export const isBodiless = (status: number): boolean =>
    (status >= 100 && status < 200) || status === 204 || status === 205 || status === 304;

/** Definition of each known status code. */
export const definitions: Readonly<Record<number, HttpErrorDefinition | undefined>> = {
    300: {
        name: "MultipleChoice",
        phrase: "Multiple Choices",
        message: "The request has more than one possible response",
    },
    301: {
        name: "MovedPermanently",
        phrase: "Moved Permanently",
        message:
            "The resource requested has been definitively moved to the URL given by the Location headers",
    },
    302: {
        name: "Found",
        phrase: "Found",
        message:
            "The resource requested has been temporarily moved to the URL given by the Location header",
    },
    303: {
        name: "SeeOther",
        phrase: "See Other",
        message: "The response to the request can be found under another URI using the GET method",
    },
    304: {
        name: "NotModified",
        phrase: "Not Modified",
        message: "The client's cached copy is up to date",
    },
    305: {
        name: "UseProxy",
        phrase: "Use Proxy",
        message: "The request should use the proxy",
    },
    307: {
        name: "TemporaryRedirect",
        phrase: "Temporary Redirect",
        message:
            "The request should be repeated with another URI, but future requests can still use the original URI",
    },
    308: {
        name: "PermanentRedirect",
        phrase: "Permanent Redirect",
        message: "The resource has been permanently moved to another location",
    },
    400: {
        name: "BadRequest",
        phrase: "Bad Request",
        message: "Missing or invalid data was provided in the request",
    },
    401: {
        name: "Unauthorized",
        phrase: "Unauthorized",
        message: "The request requires user authentication",
    },
    402: {
        name: "PaymentRequired",
        phrase: "Payment Required",
        message: "Payment is required to access the requested resource",
    },
    403: {
        name: "Forbidden",
        phrase: "Forbidden",
        message: "The client is not authorized to access the requested resource",
    },
    404: {
        name: "NotFound",
        phrase: "Not Found",
        message: "The requested resource could not be found but may be available in the future",
    },
    405: {
        name: "MethodNotAllowed",
        phrase: "Method Not Allowed",
        message: "The request method is not supported for the requested resource",
    },
    406: {
        name: "NotAcceptable",
        phrase: "Not Acceptable",
        message:
            "The requested resource is capable of generating only content not acceptable according to the Accept headers sent in the request",
    },
    407: {
        name: "ProxyAuthenticationRequired",
        phrase: "Proxy Authentication Required",
        message: "The client must first authenticate itself with the proxy",
    },
    408: {
        name: "RequestTimeout",
        phrase: "Request Timeout",
        message:
            "The server did not receive a complete request message within the time that it was prepared to wait",
    },
    409: {
        name: "Conflict",
        phrase: "Conflict",
        message:
            "The request could not be completed due to a conflict with the current state of the target resource",
    },
    410: {
        name: "Gone",
        phrase: "Gone",
        message:
            "The requested resource is no longer available at the server and no forwarding address is known",
    },
    411: {
        name: "LengthRequired",
        phrase: "Length Required",
        message: "The server refuses to accept the request without a defined Content-Length header",
    },
    412: {
        name: "PreconditionFailed",
        phrase: "Precondition Failed",
        message: "A precondition given in the request evaluated to false",
    },
    413: {
        name: "PayloadTooLarge",
        phrase: "Content Too Large",
        message: "The request is larger than the server is willing or able to process",
    },
    414: {
        name: "UriTooLong",
        phrase: "URI Too Long",
        message: "The URI provided was too long for the server to process",
    },
    415: {
        name: "UnsupportedMediaType",
        phrase: "Unsupported Media Type",
        message:
            "The server refuses to accept the request because the payload format is in an unsupported format",
    },
    416: {
        name: "RequestedRangeNotSatisfiable",
        phrase: "Range Not Satisfiable",
        message:
            "The client has asked for a portion of the file, but the server cannot supply that portion",
    },
    417: {
        name: "ExpectationFailed",
        phrase: "Expectation Failed",
        message: "The server cannot meet the requirements of the Expect request-header field",
    },
    418: {
        name: "ImATeapot",
        phrase: "I'm a Teapot",
        message: "The server refuses the attempt to brew coffee with a teapot",
    },
    421: {
        name: "MisdirectedRequest",
        phrase: "Misdirected Request",
        message: "The server is unable to produce a response due to a misdirected request",
    },
    422: {
        name: "UnprocessableEntity",
        phrase: "Unprocessable Content",
        message: "The request is well-formed but contains semantic errors",
    },
    423: {
        name: "Locked",
        phrase: "Locked",
        message: "The requested resource is locked",
    },
    424: {
        name: "FailedDependency",
        phrase: "Failed Dependency",
        message: "The request failed due to failure of a previous request",
    },
    425: {
        name: "TooEarly",
        phrase: "Too Early",
        message: "The server is unwilling to risk processing a request that might be replayed",
    },
    426: {
        name: "UpgradeRequired",
        phrase: "Upgrade Required",
        message: "The client should switch to a different protocol",
    },
    428: {
        name: "PreconditionRequired",
        phrase: "Precondition Required",
        message: "The server requires the request to be conditional",
    },
    429: {
        name: "TooManyRequests",
        phrase: "Too Many Requests",
        message: "The client has sent too many requests in a given amount of time",
    },
    431: {
        name: "RequestHeaderFieldsTooLarge",
        phrase: "Request Header Fields Too Large",
        message:
            "The server is unwilling to process the request because its header fields are too large",
    },
    451: {
        name: "UnavailableForLegalReasons",
        phrase: "Unavailable For Legal Reasons",
        message: "The server is denying access to the resource as a consequence of a legal demand",
    },
    500: {
        name: "InternalServerError",
        phrase: "Internal Server Error",
        message:
            "The server encountered an unexpected condition that prevented it from fulfilling the request",
    },
    501: {
        name: "NotImplemented",
        phrase: "Not Implemented",
        message:
            "The server either does not recognize the request method, or it lacks the ability to fulfill the request",
    },
    502: {
        name: "BadGateway",
        phrase: "Bad Gateway",
        message: "The server received an invalid response from the upstream server",
    },
    503: {
        name: "ServiceUnavailable",
        phrase: "Service Unavailable",
        message:
            "The server is temporarily unable to handle the request because of overload or maintenance",
    },
    504: {
        name: "GatewayTimeout",
        phrase: "Gateway Timeout",
        message:
            "The server did not receive a timely response from an upstream server it needed to access in order to complete the request",
    },
    505: {
        name: "HttpVersionNotSupported",
        phrase: "HTTP Version Not Supported",
        message: "The server does not support the HTTP protocol version used in the request",
    },
    506: {
        name: "VariantAlsoNegotiates",
        phrase: "Variant Also Negotiates",
        message:
            "The server has an internal configuration error: the chosen variant resource is configured to engage in transparent content negotiation itself, and is therefore not a proper end point in the negotiation process",
    },
    507: {
        name: "InsufficientStorage",
        phrase: "Insufficient Storage",
        message: "The server is unable to store the representation needed to complete the request",
    },
    508: {
        name: "LoopDetected",
        phrase: "Loop Detected",
        message: "The server detected an infinite loop while processing the request",
    },
    510: {
        name: "NotExtended",
        phrase: "Not Extended",
        message: "Further extensions to the request are required for the server to fulfill it",
    },
    511: {
        name: "NetworkAuthenticationRequired",
        phrase: "Network Authentication Required",
        message: "The client needs to authenticate to gain network access",
    },
};
