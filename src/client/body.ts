import type { ResponseLike } from "../types/client.js";

/** Body of a response, cut when it is larger than the limit. */
export interface ReadResult {
    body: unknown;
    truncated: boolean;
}

type ByteReader = {
    read(): Promise<{ done: boolean; value?: unknown }>;
    cancel(): Promise<unknown>;
};

const collector = (limit: number) => {
    const decoder = new TextDecoder();
    let text = "";
    let size = 0;
    let truncated = false;
    return {
        add(chunk: unknown): boolean {
            const length = typeof chunk === "string" ? chunk.length : (chunk as Uint8Array).length;
            const room = limit - size;
            truncated = length > room;
            size += length;
            text +=
                typeof chunk === "string"
                    ? chunk.slice(0, room)
                    : decoder.decode((chunk as Uint8Array).subarray(0, room), { stream: true });
            return !truncated;
        },
        result(): ReadResult {
            return { body: truncated ? text : text + decoder.decode(), truncated };
        },
    };
};

const readStream = async (reader: ByteReader, limit: number): Promise<ReadResult> => {
    const collected = collector(limit);
    for (;;) {
        const { done, value } = await reader.read();
        if (done) return collected.result();
        if (!collected.add(value)) {
            reader.cancel().catch(() => undefined);
            return collected.result();
        }
    }
};

const readIterable = async (chunks: AsyncIterable<unknown>, limit: number): Promise<ReadResult> => {
    const collected = collector(limit);
    for await (const chunk of chunks) {
        if (!collected.add(chunk)) break;
    }
    return collected.result();
};

/**
 * Cuts a text that is larger than the limit.
 *
 * @param body - Body of a response. Anything but a string is returned as is.
 * @param limit - Largest number of characters.
 * @returns The body, and whether it was cut.
 */
export const limitText = (body: unknown, limit: number): ReadResult =>
    typeof body === "string" && body.length > limit
        ? { body: body.slice(0, limit), truncated: true }
        : { body, truncated: false };

/**
 * Reads the body of a response up to a limit, cancelling the rest of a stream. A body already
 * consumed, or one that fails, gives no body.
 *
 * @param response - The response.
 * @param limit - Largest size that is read.
 * @returns The body, and whether it was cut.
 */
export const readBody = async (response: ResponseLike, limit: number): Promise<ReadResult> => {
    try {
        if (response.bodyUsed !== true) {
            const body = response.body as
                | ({ getReader?: () => ByteReader } & Partial<AsyncIterable<unknown>>)
                | null
                | undefined;
            if (typeof body?.getReader === "function") {
                return await readStream(body.getReader(), limit);
            }
            if (typeof body?.[Symbol.asyncIterator] === "function") {
                return await readIterable(body as AsyncIterable<unknown>, limit);
            }
            if (typeof response.text === "function") {
                return limitText(await response.text(), limit);
            }
            return limitText(body, limit);
        }
    } catch {
        return { body: undefined, truncated: false };
    }
    return { body: undefined, truncated: false };
};
