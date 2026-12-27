import "reflect-metadata";
import { BadRequestException, Controller, Get, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NotFound } from "http-response-client";
import { HttpErrorFilter, HttpErrorsModule } from "http-response-client/nest";

@Controller()
class UsersController {
    @Get("missing")
    missing(): never {
        throw new NotFound("missing");
    }

    @Get("invalid")
    invalid(): never {
        throw new BadRequestException(["name must be a string"]);
    }
}

@Module({ controllers: [UsersController], imports: [HttpErrorsModule.forRoot()] })
class WithModule {}

@Module({ controllers: [UsersController] })
class Plain {}

describe.each([
    ["the module", WithModule, false],
    ["the filter", Plain, true],
])("with %s", (_name, root, global) => {
    it("answers problem documents", async () => {
        const app = await NestFactory.create(root, { logger: false });
        if (global) app.useGlobalFilters(new HttpErrorFilter());
        await app.listen(0, "127.0.0.1");
        try {
            const url = await app.getUrl();
            const missing = await fetch(`${url}/missing`);
            expect(missing.status).toBe(404);
            expect(missing.headers.get("content-type")).toMatch(/^application\/problem\+json/);
            const invalid = (await (await fetch(`${url}/invalid`)).json()) as { details: unknown };
            expect(invalid.details).toEqual(["name must be a string"]);
        } finally {
            await app.close();
        }
    });
});
