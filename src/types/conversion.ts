import type { HttpError } from "../core/http-error.js";

/** Turns an error made by one framework into an HTTP error, or returns undefined. */
export type ErrorConversion = (value: unknown) => HttpError | undefined;
