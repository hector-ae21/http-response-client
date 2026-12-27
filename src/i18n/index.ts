import { isRecord } from "../core/record.js";
import type { ErrorTranslator, TranslationEntry, TranslationMessages } from "../types/i18n.js";
import type { TranslatorOptions } from "../types/i18n.js";
import type { Uninferred } from "../types/node.js";
import { acceptLanguageOf, chooseLanguage } from "./language.js";

export type * from "../types/i18n.js";

type Entries = Record<string, TranslationEntry<unknown> | undefined>;

const textOf = (text: unknown, params: unknown): string | undefined => {
    try {
        const result: unknown = typeof text === "function" ? text(params) : text;
        if (typeof result === "string") return result === "" ? undefined : result;
        (result as PromiseLike<unknown> | undefined)?.then?.(undefined, () => undefined);
        return undefined;
    } catch {
        return undefined;
    }
};

const lookUp = (entries: Entries, keys: readonly string[], params: unknown) => {
    let detail: string | undefined;
    let title: string | undefined;
    for (const key of keys) {
        if (!Object.hasOwn(entries, key)) continue;
        const entry: unknown = entries[key];
        detail ??= textOf(isRecord(entry) ? entry.detail : entry, params);
        title ??= textOf(isRecord(entry) ? entry.title : undefined, params);
    }
    return { detail, title };
};

/**
 * Builds the translate option from the texts of each language. The language is chosen with the
 * Accept-Language header of the request, and the texts are looked up by application code and
 * then by status, in that language and then in the fallback one. A hidden error is only looked
 * up by status, without params. A text function that fails keeps the original text.
 *
 * @param messages - Texts of each language tag.
 * @param options - Fallback language.
 * @returns A function for the translate option.
 */
export const translator = <Catalog = undefined>(
    messages: Uninferred<Readonly<Record<string, TranslationMessages<Catalog>>>>,
    options: TranslatorOptions = {},
): ErrorTranslator => {
    const catalogs = new Map(Object.entries(messages as Readonly<Record<string, Entries>>));
    const { fallback } = options;
    const available = [...new Set([...(fallback ? [fallback] : []), ...catalogs.keys()])];
    return (error, { request, expose }) => {
        const language = chooseLanguage(acceptLanguageOf(request), available) ?? fallback;
        const keys = [...(expose && error.code ? [error.code] : []), String(error.status)];
        const params = expose ? error.params : undefined;
        for (const candidate of new Set([language, fallback])) {
            const entries = candidate === undefined ? undefined : catalogs.get(candidate);
            if (candidate === undefined || !entries) continue;
            const { detail, title } = lookUp(entries, keys, params);
            if (detail !== undefined || title !== undefined) {
                return { detail, title, language: candidate };
            }
        }
        return undefined;
    };
};
