const loneSurrogate = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

/**
 * Escapes one reference token of a JSON Pointer, as in RFC 6901.
 *
 * @param segment - Property name or index.
 * @returns The escaped token.
 */
export const escapeSegment = (segment: PropertyKey): string =>
    String(segment).replace(/~/g, "~0").replace(/\//g, "~1");

/**
 * Writes a JSON Pointer as a URI fragment.
 *
 * @param pointer - Pointer with escaped tokens, empty for the whole value.
 * @returns The fragment, starting with "#".
 */
export const toFragment = (pointer: string): string =>
    `#${encodeURI(pointer.replace(loneSurrogate, "\uFFFD")).replace(/#/g, "%23")}`;
