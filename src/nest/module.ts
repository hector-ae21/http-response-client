import { Module, type DynamicModule } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import type { ErrorHandlerOptions } from "../types/handler.js";
import type { NestRequestLike } from "../types/nest.js";
import { HttpErrorFilter } from "./filter.js";

/** Module that registers HttpErrorFilter for the whole application. */
export class HttpErrorsModule {
    /**
     * @param options - Handler options.
     * @returns The module, to be imported once by the root module.
     */
    static forRoot<Incoming = NestRequestLike>(
        options: ErrorHandlerOptions<Incoming> = {},
    ): DynamicModule {
        return {
            module: HttpErrorsModule,
            providers: [{ provide: APP_FILTER, useValue: new HttpErrorFilter(options) }],
        };
    }
}

Module({})(HttpErrorsModule);
