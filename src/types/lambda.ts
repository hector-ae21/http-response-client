/** Part of an API Gateway or Application Load Balancer event given to the options by default. */
export interface LambdaEventLike {
    version?: string;
    path?: string;
    rawPath?: string;
    headers?: Record<string, string | undefined> | null;
    multiValueHeaders?: Record<string, string[] | undefined> | null;
    requestContext?: object;
}

/** Response of an error, in the shape of the event it answers. */
export interface LambdaErrorResult {
    statusCode: number;
    /** Left out for a load balancer with multi-value headers. */
    headers?: Record<string, string>;
    /** Headers with several values in API Gateway 1.0, every header in a multi-value target. */
    multiValueHeaders?: Record<string, string[]>;
    /** Cookies of an API Gateway 2.0 response. */
    cookies?: string[];
    body: string;
    isBase64Encoded: false;
}
