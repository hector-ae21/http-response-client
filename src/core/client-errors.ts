import type { HttpErrorClass } from "../types/errors.js";
import { errorClass } from "./error-class.js";

const BadRequestBase: HttpErrorClass<400> = /* @__PURE__ */ errorClass(400);
/** 400 Bad Request. */
export class BadRequest extends BadRequestBase {}

const UnauthorizedBase: HttpErrorClass<401> = /* @__PURE__ */ errorClass(401);
/** 401 Unauthorized. */
export class Unauthorized extends UnauthorizedBase {}

const PaymentRequiredBase: HttpErrorClass<402> = /* @__PURE__ */ errorClass(402);
/** 402 Payment Required. */
export class PaymentRequired extends PaymentRequiredBase {}

const ForbiddenBase: HttpErrorClass<403> = /* @__PURE__ */ errorClass(403);
/** 403 Forbidden. */
export class Forbidden extends ForbiddenBase {}

const NotFoundBase: HttpErrorClass<404> = /* @__PURE__ */ errorClass(404);
/** 404 Not Found. */
export class NotFound extends NotFoundBase {}

const MethodNotAllowedBase: HttpErrorClass<405> = /* @__PURE__ */ errorClass(405);
/** 405 Method Not Allowed. */
export class MethodNotAllowed extends MethodNotAllowedBase {}

const NotAcceptableBase: HttpErrorClass<406> = /* @__PURE__ */ errorClass(406);
/** 406 Not Acceptable. */
export class NotAcceptable extends NotAcceptableBase {}

const ProxyAuthenticationRequiredBase: HttpErrorClass<407> = /* @__PURE__ */ errorClass(407);
/** 407 Proxy Authentication Required. */
export class ProxyAuthenticationRequired extends ProxyAuthenticationRequiredBase {}

const RequestTimeoutBase: HttpErrorClass<408> = /* @__PURE__ */ errorClass(408);
/** 408 Request Timeout. */
export class RequestTimeout extends RequestTimeoutBase {}

const ConflictBase: HttpErrorClass<409> = /* @__PURE__ */ errorClass(409);
/** 409 Conflict. */
export class Conflict extends ConflictBase {}

const GoneBase: HttpErrorClass<410> = /* @__PURE__ */ errorClass(410);
/** 410 Gone. */
export class Gone extends GoneBase {}

const LengthRequiredBase: HttpErrorClass<411> = /* @__PURE__ */ errorClass(411);
/** 411 Length Required. */
export class LengthRequired extends LengthRequiredBase {}

const PreconditionFailedBase: HttpErrorClass<412> = /* @__PURE__ */ errorClass(412);
/** 412 Precondition Failed. */
export class PreconditionFailed extends PreconditionFailedBase {}

const PayloadTooLargeBase: HttpErrorClass<413> = /* @__PURE__ */ errorClass(413);
/** 413 Content Too Large. */
export class PayloadTooLarge extends PayloadTooLargeBase {}

const UriTooLongBase: HttpErrorClass<414> = /* @__PURE__ */ errorClass(414);
/** 414 URI Too Long. */
export class UriTooLong extends UriTooLongBase {}

const UnsupportedMediaTypeBase: HttpErrorClass<415> = /* @__PURE__ */ errorClass(415);
/** 415 Unsupported Media Type. */
export class UnsupportedMediaType extends UnsupportedMediaTypeBase {}

const RequestedRangeNotSatisfiableBase: HttpErrorClass<416> = /* @__PURE__ */ errorClass(416);
/** 416 Range Not Satisfiable. */
export class RequestedRangeNotSatisfiable extends RequestedRangeNotSatisfiableBase {}

const ExpectationFailedBase: HttpErrorClass<417> = /* @__PURE__ */ errorClass(417);
/** 417 Expectation Failed. */
export class ExpectationFailed extends ExpectationFailedBase {}

const ImATeapotBase: HttpErrorClass<418> = /* @__PURE__ */ errorClass(418);
/** 418 I'm a Teapot. */
export class ImATeapot extends ImATeapotBase {}

const MisdirectedRequestBase: HttpErrorClass<421> = /* @__PURE__ */ errorClass(421);
/** 421 Misdirected Request. */
export class MisdirectedRequest extends MisdirectedRequestBase {}

const UnprocessableEntityBase: HttpErrorClass<422> = /* @__PURE__ */ errorClass(422);
/** 422 Unprocessable Content. */
export class UnprocessableEntity extends UnprocessableEntityBase {}

const LockedBase: HttpErrorClass<423> = /* @__PURE__ */ errorClass(423);
/** 423 Locked. */
export class Locked extends LockedBase {}

const FailedDependencyBase: HttpErrorClass<424> = /* @__PURE__ */ errorClass(424);
/** 424 Failed Dependency. */
export class FailedDependency extends FailedDependencyBase {}

const TooEarlyBase: HttpErrorClass<425> = /* @__PURE__ */ errorClass(425);
/** 425 Too Early. */
export class TooEarly extends TooEarlyBase {}

const UpgradeRequiredBase: HttpErrorClass<426> = /* @__PURE__ */ errorClass(426);
/** 426 Upgrade Required. */
export class UpgradeRequired extends UpgradeRequiredBase {}

const PreconditionRequiredBase: HttpErrorClass<428> = /* @__PURE__ */ errorClass(428);
/** 428 Precondition Required. */
export class PreconditionRequired extends PreconditionRequiredBase {}

const TooManyRequestsBase: HttpErrorClass<429> = /* @__PURE__ */ errorClass(429);
/** 429 Too Many Requests. */
export class TooManyRequests extends TooManyRequestsBase {}

const RequestHeaderFieldsTooLargeBase: HttpErrorClass<431> = /* @__PURE__ */ errorClass(431);
/** 431 Request Header Fields Too Large. */
export class RequestHeaderFieldsTooLarge extends RequestHeaderFieldsTooLargeBase {}

const UnavailableForLegalReasonsBase: HttpErrorClass<451> = /* @__PURE__ */ errorClass(451);
/** 451 Unavailable For Legal Reasons. */
export class UnavailableForLegalReasons extends UnavailableForLegalReasonsBase {}
