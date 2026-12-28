import type { HttpError } from "../core/http-error.js";
import type { CatalogEntry } from "./catalog.js";

/** Texts of an error in one language. */
export interface Translation {
    detail?: string;
    title?: string;
    /** Language tag of the texts, sent as Content-Language. */
    language: string;
}

/** Context received by a translate function. */
export interface TranslationContext<Request = unknown> {
    request?: Request;
    /**
     * Whether the message of the error may be shown. When false, the error received only has its
     * status and the default message of it.
     */
    expose: boolean;
}

/** Translates the texts of an error, or returns undefined to keep them. */
export type ErrorTranslator<Request = unknown> = (
    error: HttpError,
    context: TranslationContext<Request>,
) => Translation | undefined;

type Text<Params> = string | ((params: Params) => string);

/** Text of one code or status: the detail, or the title and the detail. */
export type TranslationEntry<Params = never> =
    Text<Params> | { title?: string; detail?: Text<Params> };

/**
 * Codes of the errors that the library creates. A failed validation has the code
 * VALIDATION_FAILED, or VALIDATION when the Elysia adapter converts it.
 */
export type LibraryErrorCode =
    | "VALIDATION_FAILED"
    | "VALIDATION"
    | "RECORD_NOT_FOUND"
    | "UNIQUE_CONSTRAINT"
    | "FOREIGN_KEY_CONSTRAINT"
    | "RELATION_CONSTRAINT"
    | "WRITE_CONFLICT"
    | "INVALID_VALUE"
    | "DATABASE_UNAVAILABLE";

type ParamsOfEntry<Entry> = Entry extends {
    is(error: unknown): error is { readonly params: infer Params };
}
    ? Params
    : never;

type CatalogMessages<Catalog> = {
    [Code in keyof Catalog & string]?: TranslationEntry<ParamsOfEntry<Catalog[Code]>>;
} & {
    [Code in Exclude<LibraryErrorCode, keyof Catalog>]?: TranslationEntry<unknown>;
} & {
    [status: number]: TranslationEntry<unknown>;
};

/**
 * Texts of one language, by application code or status. With a catalog, only its codes, those of
 * the library and status codes are accepted.
 */
export type TranslationMessages<Catalog = undefined> =
    Catalog extends Readonly<Record<string, CatalogEntry>>
        ? CatalogMessages<Catalog>
        : Readonly<Record<string, TranslationEntry<any>>>;

/** Options of translator. */
export interface TranslatorOptions {
    /** Language used when the request accepts none of the others, or a text is missing. */
    fallback?: string;
}
