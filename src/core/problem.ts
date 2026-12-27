import type { ProblemDocument } from "../types/errors.js";
import { definitions, unexpectedMessage } from "./definitions.js";
import type { HttpError } from "./http-error.js";

const reserved = new Set([
    "type",
    "title",
    "status",
    "detail",
    "instance",
    "code",
    "details",
    "params",
    "requestId",
]);

const isSerializable = (value: unknown): boolean => {
    try {
        return JSON.stringify(value) !== undefined;
    } catch {
        return false;
    }
};

const extensionMembers = (extensions: Record<string, unknown> | undefined): [string, unknown][] => {
    try {
        return Object.entries(extensions ?? {}).filter(([name]) => !reserved.has(name));
    } catch {
        return [];
    }
};

/**
 * Builds the public RFC 9457 document of an error. A hidden error keeps the default message of
 * its status and loses its details, params and extensions. Members that cannot be serialised are left
 * out.
 *
 * @param error - The error to describe.
 * @param options - Set expose to override the rule of the error.
 * @returns The problem document.
 */
export const toProblem = (
    error: HttpError,
    options: { expose?: boolean } = {},
): ProblemDocument => {
    const expose = options.expose ?? error.expose;
    const definition = definitions[error.status];
    const members: [string, unknown][] = [
        ["type", error.type ?? "about:blank"],
        ["title", error.title ?? definition?.phrase],
        ["status", error.status],
        ["detail", expose ? error.message : (definition?.message ?? unexpectedMessage)],
        ["instance", error.instance],
        ["code", error.code],
    ];
    if (expose) {
        members.push(
            ["details", error.details],
            ["params", error.params],
            ...extensionMembers(error.extensions),
        );
    }
    return Object.fromEntries(
        members.filter(([, value]) => isSerializable(value)),
    ) as ProblemDocument;
};
