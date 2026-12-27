import { errorClass } from "./error-class.js";

/** 400 Bad Request. */
export class BadRequest extends errorClass(400) {}

/** 401 Unauthorized. */
export class Unauthorized extends errorClass(401) {}

/** 402 Payment Required. */
export class PaymentRequired extends errorClass(402) {}

/** 403 Forbidden. */
export class Forbidden extends errorClass(403) {}

/** 404 Not Found. */
export class NotFound extends errorClass(404) {}

/** 405 Method Not Allowed. */
export class MethodNotAllowed extends errorClass(405) {}

/** 406 Not Acceptable. */
export class NotAcceptable extends errorClass(406) {}

/** 407 Proxy Authentication Required. */
export class ProxyAuthenticationRequired extends errorClass(407) {}

/** 408 Request Timeout. */
export class RequestTimeout extends errorClass(408) {}

/** 409 Conflict. */
export class Conflict extends errorClass(409) {}

/** 410 Gone. */
export class Gone extends errorClass(410) {}

/** 411 Length Required. */
export class LengthRequired extends errorClass(411) {}

/** 412 Precondition Failed. */
export class PreconditionFailed extends errorClass(412) {}

/** 413 Content Too Large. */
export class PayloadTooLarge extends errorClass(413) {}

/** 414 URI Too Long. */
export class UriTooLong extends errorClass(414) {}

/** 415 Unsupported Media Type. */
export class UnsupportedMediaType extends errorClass(415) {}

/** 416 Range Not Satisfiable. */
export class RequestedRangeNotSatisfiable extends errorClass(416) {}

/** 417 Expectation Failed. */
export class ExpectationFailed extends errorClass(417) {}

/** 418 I'm a Teapot. */
export class ImATeapot extends errorClass(418) {}

/** 421 Misdirected Request. */
export class MisdirectedRequest extends errorClass(421) {}

/** 422 Unprocessable Content. */
export class UnprocessableEntity extends errorClass(422) {}

/** 423 Locked. */
export class Locked extends errorClass(423) {}

/** 424 Failed Dependency. */
export class FailedDependency extends errorClass(424) {}

/** 425 Too Early. */
export class TooEarly extends errorClass(425) {}

/** 426 Upgrade Required. */
export class UpgradeRequired extends errorClass(426) {}

/** 428 Precondition Required. */
export class PreconditionRequired extends errorClass(428) {}

/** 429 Too Many Requests. */
export class TooManyRequests extends errorClass(429) {}

/** 431 Request Header Fields Too Large. */
export class RequestHeaderFieldsTooLarge extends errorClass(431) {}

/** 451 Unavailable For Legal Reasons. */
export class UnavailableForLegalReasons extends errorClass(451) {}
