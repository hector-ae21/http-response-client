---
title: NestJS
description: Responde los errores de una aplicación NestJS con un solo filtro de excepciones.
---

Importa un módulo y cada error de tus controladores HTTP, guards y pipes se convertirá en un
documento de problema, sobre Express y sobre Fastify.

<a id="install"></a>
## Instalación

```console
npm install http-response-client @nestjs/common @nestjs/core @nestjs/platform-express reflect-metadata rxjs
```

`@nestjs/common` y `@nestjs/core` son dependencias de pares opcionales de este paquete.

<a id="application"></a>
## Una aplicación completa

El ejemplo usa decoradores: activa `experimentalDecorators` y `emitDecoratorMetadata` en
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

`GET /users/42` responde:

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
## Orden de registro

Importa `HttpErrorsModule.forRoot(options)` una sola vez, en el módulo raíz. O registra tú el
filtro en el código de arranque:

```ts title="filter.ts"
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { HttpErrorFilter } from "http-response-client/nest";

@Module({})
class AppModule {}

const app = await NestFactory.create(AppModule);
app.useGlobalFilters(new HttpErrorFilter({ format: "classic" }));
```

Los filtros enlazados con `@UseFilters` a un controlador o a un método tienen preferencia
sobre uno global, como hace Nest con cualquier filtro. Para inyectar un servicio en las
opciones, proporciona tú el filtro con un proveedor `useFactory` de `APP_FILTER` que devuelva
`new HttpErrorFilter(options)`.

<a id="not-found"></a>
## Rutas no encontradas

No hay que configurar nada. Nest lanza una `NotFoundException` ante una ruta desconocida y el
filtro la convierte. Su mensaje incluye el método y la ruta:

```json
{
    "type": "about:blank",
    "title": "Not Found",
    "status": 404,
    "detail": "Cannot GET /nothing"
}
```

<a id="async-errors"></a>
## Errores asíncronos

Nest pasa al filtro los rechazos de manejadores, guards, pipes e interceptores `async`.

<a id="converted"></a>
## Qué convierte el adaptador

Una `HttpException` conserva su estado y su mensaje:

| Respuesta de la excepción | Resultado |
| --- | --- |
| Una cadena | Es `detail` |
| Una lista de mensajes, como la de `ValidationPipe` | Se une en `detail` y se conserva en `details` |
| Un objeto con otros miembros | Esos miembros van a `details` |

La `cause` de la excepción se conserva y nunca se envía. En la aplicación anterior,
`GET /users/invalid` responde:

```json
{
    "type": "about:blank",
    "title": "Bad Request",
    "status": 400,
    "detail": "name is required, age must be a number",
    "details": ["name is required", "age must be a number"]
}
```

Como siempre, `detail` y `details` de un estado 500 o superior no se envían. En la plataforma
Fastify, los errores de Fastify se convierten como en la [página de Fastify](fastify.md).

<a id="other-contexts"></a>
## Fuera de HTTP

| Contexto | Comportamiento |
| --- | --- |
| GraphQL y RPC | El filtro no hace nada: Nest se comporta como sin él |
| Gateway de WebSocket | Emite `exception` al cliente |

Esto importa para tus datos. En GraphQL y RPC no se aplican las reglas de ocultación, `map` ni
`onError` de esta librería.

En un gateway el filtro envía lo que lleva una `WsException`: un objeto tal cual y un texto
como `{ "status": "error", "message": "..." }`. Cualquier otra cosa, incluidos un `HttpError`
o un `Error` entregado a `WsException`, la registra el `Logger` de Nest y se envía como
`Internal server error`. Las opciones no se usan ahí.

<a id="options"></a>
## Opciones

`HttpErrorsModule.forRoot` y `new HttpErrorFilter` aceptan las
[opciones comunes](../reference/options.md). Indica el tipo de petición de tu plataforma como
argumento de tipo: `forRoot<Request>({ ... })`.

<a id="limits"></a>
## Límites

- Si la respuesta ya ha empezado, el error llega a `onError` y se destruye la conexión de una
  respuesta sin terminar.
- `HttpErrorFilter` se exporta como clase, así que se puede extender; sus opciones se fijan en
  el constructor.

<a id="versions"></a>
## Versiones probadas

NestJS 10 y 11 sobre Express, NestJS 12 sobre Express y Fastify. NestJS 12 solo distribuye
módulos ES: para hacer `require` de `http-response-client/nest` con él necesitas Node.js 20.19
o posterior.

Consulta también [validación](../guides/validation.md) y el
[registro de errores](../guides/logging.md).
