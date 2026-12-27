const maxHeaderLength = 1024;
const languageRange = /^(\*|[a-z]{1,8}(-[a-z0-9]{1,8})*)$/i;
const qualityValue = /^(0(\.\d{0,3})?|1(\.0{0,3})?)$/;

interface Range {
    tag: string;
    quality: number;
}

const parse = (header: string): Range[] => {
    const limited =
        header.length > maxHeaderLength
            ? header.slice(0, Math.max(0, header.lastIndexOf(",", maxHeaderLength)))
            : header;
    const ranges: Range[] = [];
    for (const item of limited.split(",")) {
        const [tag, ...parameters] = item.split(";").map((part) => part.trim().toLowerCase());
        if (!languageRange.test(tag)) continue;
        const weight = parameters.find((parameter) => parameter.startsWith("q="))?.slice(2);
        if (weight !== undefined && !qualityValue.test(weight)) continue;
        ranges.push({ tag, quality: weight === undefined ? 1 : Number(weight) });
    }
    return ranges.sort((first, second) => second.quality - first.quality);
};

const truncate = (tag: string): string => tag.slice(0, Math.max(0, tag.lastIndexOf("-")));

/**
 * Chooses a language for an Accept-Language header, by quality value. A range matches the
 * language with the same tag, or with one of its prefixes, so es-MX matches es. A header longer
 * than 1024 characters is cut, and its invalid ranges are ignored.
 *
 * @param header - Value of the header.
 * @param available - Languages that can be chosen, the preferred one first.
 * @returns One of the available languages, or undefined when none is accepted.
 */
export const chooseLanguage = (
    header: string,
    available: readonly string[],
): string | undefined => {
    const ranges = parse(header);
    const excluded = new Set(ranges.filter(({ quality }) => quality === 0).map(({ tag }) => tag));
    const offered = available.filter((language) => !excluded.has(language.toLowerCase()));
    for (const { tag, quality } of ranges) {
        if (quality === 0) continue;
        if (tag === "*") {
            if (offered.length > 0) return offered[0];
            continue;
        }
        for (let prefix = tag; prefix !== ""; prefix = truncate(prefix)) {
            const found = offered.find((language) => language.toLowerCase() === prefix);
            if (found !== undefined) return found;
        }
    }
    return undefined;
};

type HeaderReader = (name: string) => unknown;

interface Headed {
    headers?: unknown;
    multiValueHeaders?: unknown;
    header?: unknown;
    request?: { headers?: unknown };
}

const name = "accept-language";

const readHeader = (headers: unknown): unknown => {
    if (typeof headers !== "object" || headers === null) return undefined;
    const reader = (headers as { get?: HeaderReader }).get;
    if (typeof reader === "function") return reader.call(headers, name);
    const own = (headers as Record<string, unknown>)[name];
    if (own !== undefined) return own;
    const entry = Object.entries(headers).find(([key]) => key.toLowerCase() === name);
    return entry?.[1];
};

/**
 * Reads the Accept-Language header of the request of any adapter: a headers object of Node.js or
 * of a Lambda event, with names in any case, its multiValueHeaders, a Headers object of the
 * fetch API, the request of a SvelteKit event or a header method, as that of Hono.
 *
 * @param request - Request given to the options.
 * @returns The header, or an empty text.
 */
export const acceptLanguageOf = (request: unknown): string => {
    try {
        const source = (request ?? {}) as Headed;
        const { header } = source;
        const value =
            readHeader(source.headers) ??
            readHeader(source.multiValueHeaders) ??
            readHeader(source.request?.headers) ??
            (typeof header === "function" ? header.call(request, name) : undefined);
        const text = Array.isArray(value) ? value.join(",") : value;
        return typeof text === "string" ? text : "";
    } catch {
        return "";
    }
};
