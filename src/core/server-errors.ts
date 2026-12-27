import { errorClass } from "./error-class.js";

/** 500 Internal Server Error. */
export class InternalServerError extends errorClass(500) {}

/** 501 Not Implemented. */
export class NotImplemented extends errorClass(501) {}

/** 502 Bad Gateway. */
export class BadGateway extends errorClass(502) {}

/** 503 Service Unavailable. */
export class ServiceUnavailable extends errorClass(503) {}

/** 504 Gateway Timeout. */
export class GatewayTimeout extends errorClass(504) {}

/** 505 HTTP Version Not Supported. */
export class HttpVersionNotSupported extends errorClass(505) {}

/** 506 Variant Also Negotiates. */
export class VariantAlsoNegotiates extends errorClass(506) {}

/** 507 Insufficient Storage. */
export class InsufficientStorage extends errorClass(507) {}

/** 508 Loop Detected. */
export class LoopDetected extends errorClass(508) {}

/** 510 Not Extended. */
export class NotExtended extends errorClass(510) {}

/** 511 Network Authentication Required. */
export class NetworkAuthenticationRequired extends errorClass(511) {}
