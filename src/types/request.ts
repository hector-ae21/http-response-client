/** Part of an incoming request shared by the Node based frameworks. */
export interface IncomingRequest {
    method?: string;
    url?: string;
    headers: Record<string, string | string[] | undefined>;
}
