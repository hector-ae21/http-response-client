import type { HttpError } from "../core/http-error.js";
import type { HttpErrorOptions } from "./errors.js";

/** Declaration of one error of a catalog. */
export interface ErrorDefinition {
    /** Status code, from 300 to 599. */
    readonly status: number;
    /**
     * Message, or function that builds it from the params. The params are one object, declared
     * without a default value.
     */
    readonly message: string | ((params: never) => string);
    /** Problem title. */
    readonly title?: string;
    /** Problem type URI. Overrides the type option of the catalog. */
    readonly type?: string;
    /** Response headers. */
    readonly headers?: HttpErrorOptions["headers"];
    /** Guard of the params, applied by is. Params received from a server are not trusted. */
    readonly params?: (value: unknown) => value is object;
}

/** Options of a whole catalog. */
export interface CatalogOptions {
    /** Problem type URI of the errors, or function that builds it from each code. */
    type?: string | ((code: string) => string);
}

/** Options accepted when an error of a catalog is created. Code and status are fixed. */
export type CatalogErrorOptions = Omit<HttpErrorOptions, "code" | "params">;

type MessageArguments<Definition> = Definition extends {
    readonly message: (...args: infer Arguments) => string;
}
    ? Arguments
    : [];

type GuardedParams<Definition> = Definition extends {
    readonly params: (value: unknown) => value is infer Params;
}
    ? Params
    : never;

/** Params of the errors of a definition, undefined when it has none. */
export type CatalogParams<Definition> =
    MessageArguments<Definition> extends []
        ? [GuardedParams<Definition>] extends [never]
            ? undefined
            : GuardedParams<Definition>
        : MessageArguments<Definition>[0];

/** Arguments that create the errors of a definition. */
export type CatalogArguments<Definition> =
    MessageArguments<Definition> extends []
        ? [GuardedParams<Definition>] extends [never]
            ? [options?: CatalogErrorOptions]
            : [params: GuardedParams<Definition>, options?: CatalogErrorOptions]
        : [] extends MessageArguments<Definition>
          ? [params?: MessageArguments<Definition>[0], options?: CatalogErrorOptions]
          : [params: MessageArguments<Definition>[0], options?: CatalogErrorOptions];

/** Error of a catalog code, as is recognises it. */
export type CodedError<Code extends string, Status extends number, Params> = HttpError & {
    readonly code: Code;
    readonly status: Status;
    readonly params: Params;
};

/** What every entry of a catalog has, whatever its params. */
export interface CatalogEntry {
    readonly code: string;
    readonly status: number;
    is(error: unknown): error is HttpError;
}

/** Entry of a catalog: creates the errors of one code and recognises them. */
export interface ErrorFactory<
    Code extends string,
    Definition extends ErrorDefinition,
> extends CatalogEntry {
    (
        ...args: CatalogArguments<Definition>
    ): CodedError<Code, Definition["status"], CatalogParams<Definition>>;
    readonly code: Code;
    readonly status: Definition["status"];
    /** The definition, with the problem type of the catalog applied. */
    readonly definition: Definition;
    /**
     * Tells whether a value is an error with this code and status, created here, by another copy
     * of the package or read from a response. When the definition has params, they are an object
     * and pass its guard. Without a guard their members are not checked.
     */
    is(error: unknown): error is CodedError<Code, Definition["status"], CatalogParams<Definition>>;
}

/**
 * Errors declared with defineErrors, one enumerable entry for each code. Without a type argument
 * it describes any catalog, whose entries can be read but not called.
 */
export type ErrorCatalog<
    Definitions extends Record<string, ErrorDefinition> = Record<string, ErrorDefinition>,
> = string extends keyof Definitions
    ? Readonly<Record<string, CatalogEntry & { readonly definition: ErrorDefinition }>>
    : {
          readonly [Code in keyof Definitions & string]: ErrorFactory<Code, Definitions[Code]>;
      };

/** Error of a catalog: of one of its codes, or of any of them. */
export type CatalogError<Catalog, Code extends keyof Catalog = keyof Catalog> = {
    [Key in Code]: Catalog[Key] extends { is(error: unknown): error is infer Recognised }
        ? Recognised
        : never;
}[Code];

/** Rejects the definitions whose params are not an object. */
export type ObjectParams<Definitions> = {
    [Code in keyof Definitions]: CatalogParams<Definitions[Code]> extends object | undefined
        ? unknown
        : { readonly message: "the params of a message function must be an object" };
};
