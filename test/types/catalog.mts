import {
    HttpError,
    NotFound,
    defineErrors,
    forward,
    type CatalogError,
    type ErrorCatalog,
    type ProblemDocument,
    type RemoteResponse,
} from "http-response-client";
import {
    ensureOk,
    errorFromResponse,
    forward as clientForward,
    parseError,
} from "http-response-client/client";
import { translator } from "http-response-client/i18n";

interface Credit {
    balance: number;
}

const isCredit = (value: unknown): value is Credit => typeof (value as Credit).balance === "number";

export const errors = defineErrors(
    {
        USER_NOT_FOUND: {
            status: 404,
            message: ({ id }: { id: string }) => `User ${id} does not exist`,
        },
        OUT_OF_CREDIT: { status: 402, message: "Out of credit", title: "Out of credit" },
        LOW_CREDIT: { status: 402, message: "Low credit", params: isCredit },
        EMPTY: { status: 409, message: () => "Empty" },
        SEARCH: { status: 400, message: (params?: { term: string }) => params?.term ?? "none" },
    },
    { type: (code) => `https://errors.example.com/${code}` },
);

export const created: HttpError[] = [
    errors.USER_NOT_FOUND({ id: "1" }),
    errors.USER_NOT_FOUND({ id: "1" }, { cause: new Error(), retryAfter: 1, details: [] }),
    errors.OUT_OF_CREDIT(),
    errors.OUT_OF_CREDIT({ headers: { "x-a": "b" }, expose: false }),
    errors.LOW_CREDIT({ balance: 1 }),
    errors.EMPTY(),
    errors.EMPTY({ details: 1 }),
    errors.SEARCH(),
    errors.SEARCH({ term: "x" }, { details: 1 }),
];

export const id: string = errors.USER_NOT_FOUND({ id: "1" }).params.id;
export const status: 404 = errors.USER_NOT_FOUND.status;
export const code: "USER_NOT_FOUND" = errors.USER_NOT_FOUND.code;
export const definitionStatus: 402 = errors.OUT_OF_CREDIT.definition.status;

export function read(error: unknown): string | number | undefined {
    if (errors.USER_NOT_FOUND.is(error)) return error.params.id;
    if (errors.LOW_CREDIT.is(error)) return error.params.balance;
    if (errors.OUT_OF_CREDIT.is(error)) {
        const none: undefined = error.params;
        return none;
    }
    return undefined;
}

export const named = (error: CatalogError<typeof errors, "USER_NOT_FOUND">): string =>
    error.params.id;
export const any = (error: CatalogError<typeof errors>): number => error.status;
export const catalog: ErrorCatalog = errors;
export const entries: string[] = Object.values(errors).map((entry) => entry.code);
export const translate = translator<typeof errors>({
    es: { VALIDATION: "Datos no válidos", VALIDATION_FAILED: "Datos no válidos" },
});

export const forwarded: HttpError = forward(new NotFound(), {
    only: [errors.USER_NOT_FOUND, errors.OUT_OF_CREDIT, "CODE", 404],
});
export const same: typeof forward = clientForward;

export async function client(response: Response): Promise<unknown> {
    const checked: Response = await ensureOk(response, { maxBodySize: 10 });
    const error: HttpError | undefined = await parseError(checked);
    const remote: RemoteResponse | undefined = error?.remote;
    const document: ProblemDocument | undefined = error?.toJSON();
    return [remote, document, errorFromResponse({ status: 404, headers: response.headers })];
}

export function wrong(): void {
    // @ts-expect-error unknown code
    errors.MISSING();
    // @ts-expect-error params are required
    errors.USER_NOT_FOUND();
    // @ts-expect-error wrong type of a param
    errors.USER_NOT_FOUND({ id: 1 });
    // @ts-expect-error unknown param
    errors.USER_NOT_FOUND({ id: "1", other: true });
    // @ts-expect-error no params to give
    errors.OUT_OF_CREDIT({ id: "1" });
    // @ts-expect-error the code cannot be replaced
    errors.OUT_OF_CREDIT({ code: "OTHER" });
    // @ts-expect-error the status cannot be replaced
    errors.OUT_OF_CREDIT({ status: 400 });
    // @ts-expect-error params of the guard are required
    errors.LOW_CREDIT();
    // @ts-expect-error a definition needs a status
    defineErrors({ A: { message: "a" } });
    // @ts-expect-error params must be an object
    defineErrors({ A: { status: 400, message: (id: string) => id } });
}

export function unnarrowed(error: HttpError): void {
    // @ts-expect-error params are unknown before is
    error.params.id;
}
