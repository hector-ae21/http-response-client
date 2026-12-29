import type { HttpErrorClass } from "../types/errors.js";
import { errorClass } from "./error-class.js";

const InternalServerErrorBase: HttpErrorClass<500> = /* @__PURE__ */ errorClass(500);
/** 500 Internal Server Error. */
export class InternalServerError extends InternalServerErrorBase {}

const NotImplementedBase: HttpErrorClass<501> = /* @__PURE__ */ errorClass(501);
/** 501 Not Implemented. */
export class NotImplemented extends NotImplementedBase {}

const BadGatewayBase: HttpErrorClass<502> = /* @__PURE__ */ errorClass(502);
/** 502 Bad Gateway. */
export class BadGateway extends BadGatewayBase {}

const ServiceUnavailableBase: HttpErrorClass<503> = /* @__PURE__ */ errorClass(503);
/** 503 Service Unavailable. */
export class ServiceUnavailable extends ServiceUnavailableBase {}

const GatewayTimeoutBase: HttpErrorClass<504> = /* @__PURE__ */ errorClass(504);
/** 504 Gateway Timeout. */
export class GatewayTimeout extends GatewayTimeoutBase {}

const HttpVersionNotSupportedBase: HttpErrorClass<505> = /* @__PURE__ */ errorClass(505);
/** 505 HTTP Version Not Supported. */
export class HttpVersionNotSupported extends HttpVersionNotSupportedBase {}

const VariantAlsoNegotiatesBase: HttpErrorClass<506> = /* @__PURE__ */ errorClass(506);
/** 506 Variant Also Negotiates. */
export class VariantAlsoNegotiates extends VariantAlsoNegotiatesBase {}

const InsufficientStorageBase: HttpErrorClass<507> = /* @__PURE__ */ errorClass(507);
/** 507 Insufficient Storage. */
export class InsufficientStorage extends InsufficientStorageBase {}

const LoopDetectedBase: HttpErrorClass<508> = /* @__PURE__ */ errorClass(508);
/** 508 Loop Detected. */
export class LoopDetected extends LoopDetectedBase {}

const NotExtendedBase: HttpErrorClass<510> = /* @__PURE__ */ errorClass(510);
/** 510 Not Extended. */
export class NotExtended extends NotExtendedBase {}

const NetworkAuthenticationRequiredBase: HttpErrorClass<511> = /* @__PURE__ */ errorClass(511);
/** 511 Network Authentication Required. */
export class NetworkAuthenticationRequired extends NetworkAuthenticationRequiredBase {}
