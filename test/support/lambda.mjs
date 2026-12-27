const titled = (headers) =>
    Object.fromEntries(
        Object.entries(headers).map(([name, value]) => [
            name.replace(/(^|-)\w/g, (start) => start.toUpperCase()),
            value,
        ]),
    );

export const events = {
    "API Gateway 1.0": (method, url, headers) => ({
        version: "1.0",
        httpMethod: method,
        path: url.pathname,
        headers: titled(headers),
        multiValueHeaders: {},
        requestContext: { httpMethod: method },
    }),
    "API Gateway 2.0": (method, url, headers) => ({
        version: "2.0",
        rawPath: url.pathname,
        headers,
        requestContext: { http: { method, path: url.pathname } },
    }),
    "a load balancer": (method, url, headers) => ({
        httpMethod: method,
        path: url.pathname,
        headers,
        requestContext: { elb: { targetGroupArn: "arn" } },
    }),
    "a multi-value load balancer": (method, url, headers) => ({
        httpMethod: method,
        path: url.pathname,
        multiValueHeaders: Object.fromEntries(
            Object.entries(titled({ host: url.host, ...headers })).map(([name, value]) => [
                name,
                [value],
            ]),
        ),
        requestContext: { elb: { targetGroupArn: "arn" } },
    }),
};

export function gateway(handler, toEvent) {
    return async (incoming, outgoing) => {
        const url = new URL(incoming.url, `http://${incoming.headers.host}`);
        const result = await handler(toEvent(incoming.method, url, incoming.headers), {});
        outgoing.statusCode = result.statusCode;
        for (const [name, value] of Object.entries(result.headers ?? {})) {
            outgoing.setHeader(name, value);
        }
        for (const [name, values] of Object.entries(result.multiValueHeaders ?? {})) {
            outgoing.setHeader(name, values);
        }
        if (result.cookies) outgoing.setHeader("set-cookie", result.cookies);
        outgoing.end(result.body);
    };
}
