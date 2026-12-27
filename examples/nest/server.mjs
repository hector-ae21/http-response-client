import "reflect-metadata";
import { Controller, Get, Module, Param } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NotFound } from "http-response-client";
import { HttpErrorsModule } from "http-response-client/nest";

class UsersController {
    find(id) {
        throw new NotFound(`User ${id} does not exist`, { code: "USER_NOT_FOUND" });
    }
}

Controller("users")(UsersController);
Param("id")(UsersController.prototype, "find", 0);
Get(":id")(
    UsersController.prototype,
    "find",
    Object.getOwnPropertyDescriptor(UsersController.prototype, "find"),
);

class AppModule {}

Module({ controllers: [UsersController], imports: [HttpErrorsModule.forRoot()] })(AppModule);

const app = await NestFactory.create(AppModule, { logger: false });
await app.listen(process.env.PORT ?? 3000);
console.log(`http://localhost:${app.getHttpServer().address().port}`);
