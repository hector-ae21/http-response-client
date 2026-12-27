import { NotFound } from "http-response-client";
import { withErrors } from "http-response-client/fetch";

export const GET = withErrors(async (request, { params }) => {
    const { id } = await params;
    throw new NotFound(`User ${id} does not exist`, { code: "USER_NOT_FOUND" });
});
