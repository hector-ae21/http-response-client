import { createError } from "../core/create-error.js";
import type { HttpError } from "../core/http-error.js";
import { isRecord } from "../core/record.js";
import { isRequestId } from "../core/request-id.js";
import type { ClientOptions, ResponseData, ResponseLike } from "../types/client.js";
import { limitText, readBody, type ReadResult } from "./body.js";
import { readHeaders, retryAfterSeconds } from "./headers.js";
import { parseJson, readErrorBody } from "./parse.js";

export { forward } from "../core/forward.js";
export type * from "../types/client.js";

const defaultMaxBodySize = 1024 * 1024;

const sizeLimit = ({ maxBodySize }: ClientOptions): number =>
    typeof maxBodySize === "number" && maxBodySize >= 0 ? maxBodySize : defaultMaxBodySize;

const isFailure = (status: unknown): boolean => typeof status === "number" && status >= 400;

const buildError = (
    status: number,
    headers: unknown,
    url: unknown,
    { body, truncated }: ReadResult,
): HttpError => {
    const copied = readHeaders(headers);
    const parsed = truncated ? body : parseJson(body);
    const error = createError(status, readErrorBody(parsed, copied["content-type"]));
    const requestId = isRecord(parsed) ? parsed.requestId : undefined;
    Object.defineProperty(error, "remote", {
        value: Object.freeze({
            status,
            url: typeof url === "string" && url !== "" ? url : undefined,
            headers: Object.freeze(copied),
            body: parsed,
            retryAfter: retryAfterSeconds(copied["retry-after"]),
            ...(isRequestId(requestId) && { requestId }),
        }),
    });
    return error;
};

/**
 * Builds the error of a response that was already received, for axios and other clients. The
 * error is an instance of the class of the status, whatever the body says, and keeps the
 * response in its remote property. A status above 599 is not valid, and RFC 9110 section 15
 * has a client treat it as a server error: the error is a hidden HttpError with status 500,
 * without the class of a status, and remote.status keeps the received value.
 *
 * @param response - Status, headers, body and address.
 * @param options - Client options.
 * @returns The error, or undefined for a status below 400.
 */
export const errorFromResponse = (
    response: ResponseData,
    options: ClientOptions = {},
): HttpError | undefined => {
    if (!isFailure(response.status)) return undefined;
    return buildError(
        response.status,
        response.headers,
        response.url,
        limitText(response.body, sizeLimit(options)),
    );
};

/**
 * Reads the error of a fetch response, consuming its body. The body of a response below 400 is
 * not touched.
 *
 * @param response - The response.
 * @param options - Client options.
 * @returns The error, or undefined for a status below 400.
 */
export const parseError = async (
    response: ResponseLike,
    options: ClientOptions = {},
): Promise<HttpError | undefined> => {
    if (!isFailure(response.status)) return undefined;
    const body = await readBody(response, sizeLimit(options));
    return buildError(response.status, response.headers, response.url, body);
};

/**
 * Throws the error of a fetch response with a status of 400 or above.
 *
 * @param response - The response.
 * @param options - Client options.
 * @returns The same response, with its body unread.
 * @throws HttpError with the remote property.
 */
export const ensureOk = async <Response extends ResponseLike>(
    response: Response,
    options: ClientOptions = {},
): Promise<Response> => {
    const error = await parseError(response, options);
    if (error) throw error;
    return response;
};
