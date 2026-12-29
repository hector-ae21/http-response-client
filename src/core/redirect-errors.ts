import type { HttpErrorClass } from "../types/errors.js";
import { errorClass } from "./error-class.js";

const MultipleChoiceBase: HttpErrorClass<300> = /* @__PURE__ */ errorClass(300);
/** 300 Multiple Choices. */
export class MultipleChoice extends MultipleChoiceBase {}

const MovedPermanentlyBase: HttpErrorClass<301> = /* @__PURE__ */ errorClass(301);
/** 301 Moved Permanently. */
export class MovedPermanently extends MovedPermanentlyBase {}

const FoundBase: HttpErrorClass<302> = /* @__PURE__ */ errorClass(302);
/** 302 Found. */
export class Found extends FoundBase {}

const SeeOtherBase: HttpErrorClass<303> = /* @__PURE__ */ errorClass(303);
/** 303 See Other. */
export class SeeOther extends SeeOtherBase {}

const NotModifiedBase: HttpErrorClass<304> = /* @__PURE__ */ errorClass(304);
/** 304 Not Modified. */
export class NotModified extends NotModifiedBase {}

const UseProxyBase: HttpErrorClass<305> = /* @__PURE__ */ errorClass(305);
/** 305 Use Proxy. */
export class UseProxy extends UseProxyBase {}

const TemporaryRedirectBase: HttpErrorClass<307> = /* @__PURE__ */ errorClass(307);
/** 307 Temporary Redirect. */
export class TemporaryRedirect extends TemporaryRedirectBase {}

const PermanentRedirectBase: HttpErrorClass<308> = /* @__PURE__ */ errorClass(308);
/** 308 Permanent Redirect. */
export class PermanentRedirect extends PermanentRedirectBase {}
