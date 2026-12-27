/** Route handler of the fetch API whose first argument is the request. */
export type FetchHandler<Arguments extends [Request, ...unknown[]]> = (
    ...args: Arguments
) => Response | Promise<Response>;
