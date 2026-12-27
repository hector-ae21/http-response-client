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
    [member: string]: unknown;
}
