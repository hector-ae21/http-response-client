/** Part of a SvelteKit request event given to the options by default. */
export interface SvelteKitEventLike {
    request: Request;
    url: URL;
}

/** Handler of a +server file of SvelteKit. */
export type SvelteKitHandler<Event = SvelteKitEventLike> = (
    event: Event,
) => Response | Promise<Response>;
