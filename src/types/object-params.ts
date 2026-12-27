import type { CatalogParams } from "./catalog.js";

/** Rejects the definitions whose params are not an object. */
export type ObjectParams<Definitions> = {
    [Code in keyof Definitions]: CatalogParams<Definitions[Code]> extends object | undefined
        ? unknown
        : { readonly message: "the params of a message function must be an object" };
};
