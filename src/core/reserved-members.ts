/**
 * Members of a problem document that the library defines. The server does not take them from
 * the extensions of an error, and the client does not read them as extensions.
 */
export const reservedMembers: ReadonlySet<string> = new Set([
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
