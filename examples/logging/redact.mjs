import { ensureOk } from "http-response-client/client";
import { withErrors } from "http-response-client/fetch";

const otherService = async () =>
    new Response(JSON.stringify({ detail: "The token of ada@example.com expired" }), {
        status: 401,
        headers: { "content-type": "application/problem+json", "set-cookie": "session=abc123" },
    });

const onError = (original, { error, requestId }) => {
    const remote = original?.remote;
    console.log(
        JSON.stringify({
            requestId,
            status: error.status,
            thrown: original?.constructor?.name,
            upstream: remote && { status: remote.status, requestId: remote.requestId },
        }),
    );
};

const handler = withErrors(async () => ensureOk(await otherService()), {
    onError,
    requestId: () => "req-7f3a",
});

await handler(new Request("http://localhost/accounts/42"));
