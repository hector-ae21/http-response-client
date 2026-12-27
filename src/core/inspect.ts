/**
 * Reads from a value that may be hostile, such as a revoked Proxy or an object with a getter
 * that throws.
 *
 * @param read - Function that reads the value.
 * @returns What it gives, or undefined when it throws.
 */
export const attempt = <Result>(read: () => Result): Result | undefined => {
    try {
        return read();
    } catch {
        return undefined;
    }
};

/**
 * The instanceof operator, without letting a hostile value make it throw.
 *
 * @param value - Value to check.
 * @param type - Class.
 * @returns True for an instance of the class.
 */
export const isInstanceOf = <Instance>(
    value: unknown,
    type: abstract new (...args: never[]) => Instance,
): value is Instance => attempt(() => value instanceof type) === true;

/**
 * Tells whether a value is a real Error, of this realm or of another one. A JSON value never is.
 *
 * @param value - Value to check.
 * @returns True for an Error.
 */
export const isError = (value: unknown): value is Error =>
    attempt(
        () =>
            value instanceof Error ||
            (typeof value === "object" &&
                value !== null &&
                !(Symbol.toStringTag in value) &&
                Object.prototype.toString.call(value) === "[object Error]"),
    ) === true;

/**
 * Tells whether an object has the shape that parsing JSON gives: its prototype is null or the
 * Object prototype of any realm.
 *
 * @param value - Object to check.
 * @returns True for a plain object. A value that cannot be inspected counts as one.
 */
export const isPlainObject = (value: object): boolean =>
    attempt(() => {
        const prototype: unknown = Object.getPrototypeOf(value);
        return prototype === null || Object.getPrototypeOf(prototype) === null;
    }) !== false;

/**
 * Tells whether a Boom error reports the response of another service, as the ones of
 * the Wreck client do.
 *
 * @param value - Value to check.
 * @returns True when its data says it is a response error.
 */
export const isUpstreamError = (value: unknown): boolean =>
    attempt(() => {
        const { isBoom, data } = value as {
            isBoom?: unknown;
            data?: { isResponseError?: unknown };
        };
        return isBoom === true && data?.isResponseError === true;
    }) === true;
