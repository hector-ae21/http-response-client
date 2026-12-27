import "reflect-metadata";
import { createRequire } from "node:module";
import * as common from "@nestjs/common";
import * as core from "@nestjs/core";
import { ExpressAdapter } from "@nestjs/platform-express";
import { HttpErrorFilter, HttpErrorsModule } from "http-response-client/nest";

const require = createRequire(import.meta.url);
const fastify = await import("@nestjs/platform-fastify").catch((error) => {
    if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
    return undefined;
});

export const version = require("@nestjs/core/package.json").version.split(".")[0];

export const platforms = fastify ? ["express", "fastify"] : ["express"];

export async function createApplication({
    platform = "express",
    routes = [],
    options,
    register = "module",
}) {
    class Routes {}
    common.Controller()(Routes);
    routes.forEach((route, index) => {
        const name = `route${index}`;
        Routes.prototype[name] = function (response) {
            if (platform === "express") response.set(route.prepare ?? {});
            else response.headers(route.prepare ?? {});
            return route.run(response);
        };
        common.Res({ passthrough: true })(Routes.prototype, name, 0);
        const method = route.method === "post" ? common.Post : common.Get;
        method(route.path)(
            Routes.prototype,
            name,
            Object.getOwnPropertyDescriptor(Routes.prototype, name),
        );
    });

    class Application {}
    common.Module({
        controllers: [Routes],
        imports: register === "module" ? [HttpErrorsModule.forRoot(options)] : [],
    })(Application);

    const server =
        platform === "express"
            ? new ExpressAdapter()
            : new fastify.FastifyAdapter({ forceCloseConnections: true });
    const app = await core.NestFactory.create(Application, server, {
        logger: false,
        abortOnError: false,
    });
    if (register === "filter") app.useGlobalFilters(new HttpErrorFilter(options));
    await app.listen(0, "127.0.0.1");
    return { port: app.getHttpServer().address().port, close: () => app.close() };
}
