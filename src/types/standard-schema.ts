/** Segment of the path of a Standard Schema issue. */
export interface StandardPathSegment {
    readonly key: PropertyKey;
}

/** Problem found by a schema. */
export interface StandardIssue {
    readonly message: string;
    readonly path?: ReadonlyArray<PropertyKey | StandardPathSegment> | undefined;
}

/** Outcome of a validation: the typed value, or the issues. */
export type StandardResult<Output> =
    | { readonly value: Output; readonly issues?: undefined }
    | { readonly issues: ReadonlyArray<StandardIssue> };

/** Part of the Standard Schema v1 interface used by the library. */
export interface StandardSchemaV1<Input = unknown, Output = Input> {
    readonly "~standard": {
        readonly version: 1;
        readonly vendor: string;
        readonly validate: (
            value: unknown,
        ) => StandardResult<Output> | Promise<StandardResult<Output>>;
        readonly types?: { readonly input: Input; readonly output: Output } | undefined;
    };
}

/** Type of the value that a schema gives. */
export type StandardOutput<Schema extends StandardSchemaV1> = NonNullable<
    Schema["~standard"]["types"]
>["output"];
