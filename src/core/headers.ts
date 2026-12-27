import type { HttpErrorOptions, HttpHeaders } from "../types/errors.js";

const token = /^[!#$%&'*+\-.^_`|~0-9a-z]+$/;
const forbidden = /[^\t\x20-\x7e\x80-\xff]/;
const lineBreak = /[\r\n\0]/;
const unsafeInUrl = /(?:[^\x21-\x7e]|["<>\\^`{|}]|%(?![0-9A-Fa-f]{2}))+/g;
const reserved = new Set([
    "content-type",
    "content-length",
    "content-encoding",
    "transfer-encoding",
]);

const toValue = (value: unknown): string | string[] | undefined => {
    if (typeof value === "string") return value;
    if (typeof value === "number") return String(value);
    if (Array.isArray(value) && value.every((item) => typeof item === "string")) return [...value];
    return undefined;
};

const toRetryAfter = (value: unknown): string | undefined => {
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? undefined : value.toUTCString();
    }
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return undefined;
    return String(Math.ceil(value));
};

/**
 * Headers of a response being prepared that would corrupt an error response. An adapter removes
 * them before it writes the headers of the error, which are kept.
 */
export const staleHeaders: readonly string[] = [
    "cache-control",
    "content-disposition",
    "content-encoding",
    "content-language",
    "content-length",
    "content-range",
    "etag",
    "expires",
    "last-modified",
    "transfer-encoding",
];

const cacheHeaders = new Set(["cache-control", "etag", "expires", "last-modified"]);

/**
 * Stale headers of an error response. A 304 keeps the ones that describe the cached copy.
 *
 * @param status - Status of the response.
 * @returns Names of the headers to remove.
 */
export const staleHeadersOf = (status: number): readonly string[] =>
    status === 304 ? staleHeaders.filter((name) => !cacheHeaders.has(name)) : staleHeaders;

/**
 * Builds the headers of an error from its headers option and its header shortcuts.
 *
 * @param options - Options of the error.
 * @returns Headers with lower-case names.
 */
export const buildHeaders = (options: HttpErrorOptions): HttpHeaders => {
    const { headers, location, retryAfter, allow, authenticate } = options;
    const entries: [string, unknown][] = Object.entries(headers ?? {});
    entries.push(
        ["location", location],
        ["retry-after", toRetryAfter(retryAfter)],
        ["allow", Array.isArray(allow) ? allow.join(", ") : allow],
        ["www-authenticate", authenticate],
    );
    const result: [string, string | string[]][] = [];
    for (const [name, raw] of entries) {
        const value = toValue(raw);
        if (value !== undefined) result.push([name.toLowerCase(), value]);
    }
    return Object.fromEntries(result);
};

/**
 * Joins the names of Vary headers, without repeating any.
 *
 * @param values - Header values, texts or lists. Any other value is ignored.
 * @returns The joined header, "*" when one of them is.
 */
export const mergeVary = (...values: unknown[]): string => {
    const names = new Map<string, string>();
    for (const value of values.flat()) {
        if (typeof value !== "string") continue;
        for (const part of value.split(",")) {
            const name = part.trim();
            if (name !== "" && !names.has(name.toLowerCase())) names.set(name.toLowerCase(), name);
        }
    }
    return names.has("*") ? "*" : [...names.values()].join(", ");
};

/**
 * Keeps the headers that can safely be written in a response. The location is percent-encoded,
 * and the headers that describe the body are ignored.
 *
 * @param headers - Headers of an error.
 * @returns Headers that are safe to send.
 */
export const safeHeaders = (headers: HttpHeaders): HttpHeaders => {
    const result: [string, string | string[]][] = [];
    for (const [key, raw] of Object.entries(headers)) {
        const name = key.toLowerCase();
        let value = toValue(raw);
        if (value === undefined || !token.test(name) || reserved.has(name)) continue;
        if (name === "location") {
            if (typeof value !== "string" || lineBreak.test(value)) continue;
            try {
                value = value.replace(unsafeInUrl, encodeURIComponent);
            } catch {
                continue;
            }
        }
        if ([value].flat().some((item) => forbidden.test(item))) continue;
        result.push([name, value]);
    }
    return Object.fromEntries(result);
};
