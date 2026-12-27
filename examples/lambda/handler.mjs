import { NotFound } from "http-response-client";
import { withErrors } from "http-response-client/lambda";

export const handler = withErrors(async (event) => {
    const { id } = event.pathParameters;
    throw new NotFound(`User ${id} does not exist`, { code: "USER_NOT_FOUND" });
});
