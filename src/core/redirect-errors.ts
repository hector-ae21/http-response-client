import { errorClass } from "./error-class.js";

/** 300 Multiple Choices. */
export class MultipleChoice extends errorClass(300) {}

/** 301 Moved Permanently. */
export class MovedPermanently extends errorClass(301) {}

/** 302 Found. */
export class Found extends errorClass(302) {}

/** 303 See Other. */
export class SeeOther extends errorClass(303) {}

/** 304 Not Modified. */
export class NotModified extends errorClass(304) {}

/** 305 Use Proxy. */
export class UseProxy extends errorClass(305) {}

/** 306 Unused. */
export class Unused extends errorClass(306) {}

/** 307 Temporary Redirect. */
export class TemporaryRedirect extends errorClass(307) {}

/** 308 Permanent Redirect. */
export class PermanentRedirect extends errorClass(308) {}
