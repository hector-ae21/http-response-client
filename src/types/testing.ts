import type { ValidationIssue } from "./validation.js";

/** Members that a problem response is expected to have. */
export interface ProblemExpectation {
    status?: number;
    type?: string;
    title?: string;
    detail?: string;
    instance?: string;
    code?: string;
    details?: unknown;
    params?: unknown;
    requestId?: string;
    errors?: readonly ValidationIssue[];
    [member: string]: unknown;
}
