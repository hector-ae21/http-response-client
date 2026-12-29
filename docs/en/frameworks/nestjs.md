---
title: NestJS
description: Answer the errors of a NestJS application with one exception filter.
---

Import one module and every error of your HTTP controllers, guards and pipes becomes a problem
document, on Express and on Fastify.

## Install

```console
npm install http-response-client @nestjs/common @nestjs/core @nestjs/platform-express reflect-metadata rxjs
```

`@nestjs/common` and `@nestjs/core` are optional peer dependencies of this package.

<a id="application"></a>
## A complete application

The example uses decorators: enable `experimentalDecorators` and `emitDecoratorMetadata` in
`tsconfig.json`.

<!-- run -->

```ts title="main.ts"
import "reflect-metadata";
import { BadRequestException, Controller, Get, Module, Param } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NotFound } from "http-response-client";
import { HttpErrorsModule } from "http-response-client/nest";

@Controller("users")
class UsersController {
    @Get("invalid")
    invalid(): never {
        throw new BadRequestException(["name is required", "age must be a number"]);
    }

    @Get(":id")
    async find(@Param("id") id: string): Promise<never> {
        throw new NotFound(`User ${id} does not exist`, { code: "USER_NOT_FOUND" });
    }
}

@Module({
    imports: [HttpErrorsModule.forRoot({ onError: (original) => console.error(original) })],
    controllers: [UsersController],
})
class AppModule {}

const app = await NestFactory.create(AppModule, { logger: false });
await app.listen(0);
const base = `http://localhost:${app.getHttpServer().address().port}`;

const response = await fetch(`${base}/users/42`);
console.log(response.status, response.headers.get("content-type"));
console.log(await response.text());

console.log(await (await fetch(`${base}/users/invalid`)).text());
console.log(await (await fetch(`${base}/nothing`)).text());
await app.close();
```

`GET /users/42` answers:

```http
HTTP/1.1 404 Not Found
content-type: application/problem+json

{
    "type": "about:blank",
    "title": "Not Found",
    "status": 404,
    "detail": "User 42 does not exist",
    "code": "USER_NOT_FOUND"
}
```

<a id="order"></a>
## Order of registration

Import `HttpErrorsModule.forRoot(options)` once, in the root module. Or register the filter
yourself in the bootstrap code:

```ts title="filter.ts"
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { HttpErrorFilter } from "http-response-client/nest";

@Module({})
class AppModule {}

const app = await NestFactory.create(AppModule);
app.useGlobalFilters(new HttpErrorFilter({ format: "classic" }));
```

Filters bound with `@UseFilters` to a controller or a method take precedence over a global one,
as Nest does with any filter. To inject a service into the options, provide the filter yourself
with a `useFactory` provider of `APP_FILTER` that returns `new HttpErrorFilter(options)`.

## Not found

No setup is needed. Nest throws a `NotFoundException` for an unknown route, and the filter
converts it. Its message includes the method and path:

```json
{
    "type": "about:blank",
    "title": "Not Found",
    "status": 404,
    "detail": "Cannot GET /nothing"
}
```

## Async errors

Nest passes the rejections of `async` handlers, guards, pipes and interceptors to the filter.

<a id="converted"></a>
## What the adapter converts

An `HttpException` keeps its status and message:

| Response of the exception | Result |
| --- | --- |
| A string | It is `detail` |
| A list of messages, such as that of `ValidationPipe` | Joined into `detail` and kept in `details` |
| An object with other members | Those members go to `details` |

The `cause` of the exception is kept and never sent. In the application above,
`GET /users/invalid` answers:

```json
{
    "type": "about:blank",
    "title": "Bad Request",
    "status": 400,
    "detail": "name is required, age must be a number",
    "details": ["name is required", "age must be a number"]
}
```

As always, `detail` and `details` of a status of 500 or above are not sent. On the Fastify
platform, the errors of Fastify are converted as on the [Fastify page](fastify.md).

<a id="other-contexts"></a>
## Outside HTTP

| Context | Behavior |
| --- | --- |
| GraphQL and RPC | The filter does nothing: Nest behaves as without it |
| WebSocket gateway | Emits `exception` to the client |

This matters for your data. In GraphQL and RPC the hiding rules, `map` and `onError` of this
library do not apply.

On a gateway the filter sends what a `WsException` carries: an object as it is, a text as
`{ "status": "error", "message": "..." }`. Anything else, an `HttpError` or an `Error` given to
`WsException` included, is logged by Nest's `Logger` and sent as `Internal server error`. The
options are not used there.

## Options

`HttpErrorsModule.forRoot` and `new HttpErrorFilter` take the
[common options](../reference/options.md). Give the request type of your platform as the type
argument: `forRoot<Request>({ ... })`.

## Limits

- If the response has already started, the error is reported to `onError` and an unfinished
  response has its connection destroyed.
- `HttpErrorFilter` is exported as a class, so it can be extended; its options are set in the
  constructor.

<a id="versions"></a>
## Tested versions

NestJS 10 and 11 on Express, NestJS 12 on Express and Fastify. NestJS 12 ships only ES
modules: to `require` `http-response-client/nest` with it you need Node.js 20.19 or later.

See also [validation](../guides/validation.md) and [logging](../guides/logging.md).
