import { NotFound } from "http-response-client";
import { withErrors } from "http-response-client/sveltekit";

export const GET = withErrors(({ params }) => {
    throw new NotFound(`User ${params.id} does not exist`, { code: "USER_NOT_FOUND" });
});
