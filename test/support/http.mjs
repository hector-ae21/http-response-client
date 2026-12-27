import { request as httpRequest } from "node:http";

export function send(port, path, { method = "GET", body, headers } = {}) {
    return new Promise((resolve, reject) => {
        const request = httpRequest(
            { host: "127.0.0.1", port, path, method, headers },
            (response) => {
                let text = "";
                response.setEncoding("utf8");
                response.on("data", (chunk) => (text += chunk));
                response.on("aborted", () => reject(new Error("aborted")));
                response.on("error", reject);
                response.on("end", () =>
                    resolve({
                        status: response.statusCode,
                        headers: response.headers,
                        body: text,
                    }),
                );
            },
        );
        request.on("error", reject);
        request.end(body);
    });
}

export function listening(server) {
    return new Promise((resolve, reject) => {
        server.once("error", reject);
        if (server.listening) resolve();
        else server.once("listening", resolve);
    });
}

export function close(server) {
    return new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections?.();
    });
}

export async function serve(server) {
    server.listen(0, "127.0.0.1");
    await listening(server);
    return { port: server.address().port, close: () => close(server) };
}

export function bridge(handle) {
    return async (incoming, outgoing) => {
        const request = new Request(`http://${incoming.headers.host}${incoming.url}`, {
            method: incoming.method,
            headers: incoming.headers,
        });
        const response = await handle(request);
        outgoing.statusCode = response.status;
        for (const [name, value] of response.headers) {
            if (name !== "set-cookie") outgoing.setHeader(name, value);
        }
        const cookies = response.headers.getSetCookie();
        if (cookies.length > 0) outgoing.setHeader("set-cookie", cookies);
        outgoing.end(response.body === null ? undefined : await response.text());
    };
}
