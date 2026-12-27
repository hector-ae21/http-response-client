/**
 * Clears a status message set by a route, so that Node.js writes the standard phrase of the
 * status. An invalid one would make the write throw. HTTP/2 has no status message.
 *
 * @param response - Response of Node.js that has not started.
 */
export const resetStatusMessage = (response: { statusMessage?: string }): void => {
    if (!("stream" in response) && response.statusMessage) response.statusMessage = "";
};
