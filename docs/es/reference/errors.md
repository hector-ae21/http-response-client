---
title: Errores
description: Las clases de error y sus códigos de estado.
---

Hay una clase para cada código de estado que conoce la librería. Todas extienden `HttpError` y todas las exporta `http-response-client`.

```ts
import { NotFound } from 'http-response-client';

new NotFound();
new NotFound('User 42 does not exist', { code: 'USER_NOT_FOUND' });
new NotFound({ message: 'User 42 does not exist', code: 'USER_NOT_FOUND' });
```

Una clase admite un mensaje y unas [opciones](options.md), o un único objeto con ambas cosas. Un `Error` puesto en el lugar de las opciones pasa a ser la `cause`, y TypeScript lo rechaza: escribe `{ cause: error }`.

<a id="status-classes"></a>
## Clases por estado

El `name` de una clase es también el `name` por defecto de sus errores. El mensaje es el que se usa por defecto, cuando no das ninguno; la librería los define en inglés.

| Estado | Clase | `name` | Mensaje por defecto |
| --- | --- | --- | --- |
| 300 | `MultipleChoice` | `MultipleChoice` | The request has more than one possible response |
| 301 | `MovedPermanently` | `MovedPermanently` | The resource requested has been definitively moved to the URL given by the Location headers |
| 302 | `Found` | `Found` | The resource requested has been temporarily moved to the URL given by the Location header |
| 303 | `SeeOther` | `SeeOther` | The response to the request can be found under another URI using the GET method |
| 304 | `NotModified` | `NotModified` | The client's cached copy is up to date |
| 305 | `UseProxy` | `UseProxy` | The request should use the proxy |
| 307 | `TemporaryRedirect` | `TemporaryRedirect` | The request should be repeated with another URI, but future requests can still use the original URI |
| 308 | `PermanentRedirect` | `PermanentRedirect` | The resource has been permanently moved to another location |
| 400 | `BadRequest` | `BadRequest` | Missing or invalid data was provided in the request |
| 401 | `Unauthorized` | `Unauthorized` | The request requires user authentication |
| 402 | `PaymentRequired` | `PaymentRequired` | Payment is required to access the requested resource |
| 403 | `Forbidden` | `Forbidden` | The client is not authorized to access the requested resource |
| 404 | `NotFound` | `NotFound` | The requested resource could not be found but may be available in the future |
| 405 | `MethodNotAllowed` | `MethodNotAllowed` | The request method is not supported for the requested resource |
| 406 | `NotAcceptable` | `NotAcceptable` | The requested resource is capable of generating only content not acceptable according to the Accept headers sent in the request |
| 407 | `ProxyAuthenticationRequired` | `ProxyAuthenticationRequired` | The client must first authenticate itself with the proxy |
| 408 | `RequestTimeout` | `RequestTimeout` | The server did not receive a complete request message within the time that it was prepared to wait |
| 409 | `Conflict` | `Conflict` | The request could not be completed due to a conflict with the current state of the target resource |
| 410 | `Gone` | `Gone` | The requested resource is no longer available at the server and no forwarding address is known |
| 411 | `LengthRequired` | `LengthRequired` | The server refuses to accept the request without a defined Content-Length header |
| 412 | `PreconditionFailed` | `PreconditionFailed` | A precondition given in the request evaluated to false |
| 413 | `PayloadTooLarge` | `PayloadTooLarge` | The request is larger than the server is willing or able to process |
| 414 | `UriTooLong` | `UriTooLong` | The URI provided was too long for the server to process |
| 415 | `UnsupportedMediaType` | `UnsupportedMediaType` | The server refuses to accept the request because the payload format is in an unsupported format |
| 416 | `RequestedRangeNotSatisfiable` | `RequestedRangeNotSatisfiable` | The client has asked for a portion of the file, but the server cannot supply that portion |
| 417 | `ExpectationFailed` | `ExpectationFailed` | The server cannot meet the requirements of the Expect request-header field |
| 418 | `ImATeapot` | `ImATeapot` | The server refuses the attempt to brew coffee with a teapot |
| 421 | `MisdirectedRequest` | `MisdirectedRequest` | The server is unable to produce a response due to a misdirected request |
| 422 | `UnprocessableEntity` | `UnprocessableEntity` | The request is well-formed but contains semantic errors |
| 423 | `Locked` | `Locked` | The requested resource is locked |
| 424 | `FailedDependency` | `FailedDependency` | The request failed due to failure of a previous request |
| 425 | `TooEarly` | `TooEarly` | The server is unwilling to risk processing a request that might be replayed |
| 426 | `UpgradeRequired` | `UpgradeRequired` | The client should switch to a different protocol |
| 428 | `PreconditionRequired` | `PreconditionRequired` | The server requires the request to be conditional |
| 429 | `TooManyRequests` | `TooManyRequests` | The client has sent too many requests in a given amount of time |
| 431 | `RequestHeaderFieldsTooLarge` | `RequestHeaderFieldsTooLarge` | The server is unwilling to process the request because its header fields are too large |
| 451 | `UnavailableForLegalReasons` | `UnavailableForLegalReasons` | The server is denying access to the resource as a consequence of a legal demand |
| 500 | `InternalServerError` | `InternalServerError` | The server encountered an unexpected condition that prevented it from fulfilling the request |
| 501 | `NotImplemented` | `NotImplemented` | The server either does not recognize the request method, or it lacks the ability to fulfill the request |
| 502 | `BadGateway` | `BadGateway` | The server received an invalid response from the upstream server |
| 503 | `ServiceUnavailable` | `ServiceUnavailable` | The server is temporarily unable to handle the request because of overload or maintenance |
| 504 | `GatewayTimeout` | `GatewayTimeout` | The server did not receive a timely response from an upstream server it needed to access in order to complete the request |
| 505 | `HttpVersionNotSupported` | `HttpVersionNotSupported` | The server does not support the HTTP protocol version used in the request |
| 506 | `VariantAlsoNegotiates` | `VariantAlsoNegotiates` | The server has an internal configuration error: the chosen variant resource is configured to engage in transparent content negotiation itself, and is therefore not a proper end point in the negotiation process |
| 507 | `InsufficientStorage` | `InsufficientStorage` | The server is unable to store the representation needed to complete the request |
| 508 | `LoopDetected` | `LoopDetected` | The server detected an infinite loop while processing the request |
| 510 | `NotExtended` | `NotExtended` | Further extensions to the request are required for the server to fulfill it |
| 511 | `NetworkAuthenticationRequired` | `NetworkAuthenticationRequired` | The client needs to authenticate to gain network access |

Un estado sin clase, como el 306 o el 499, es un `HttpError` sin más, creado con [`createError`](create-and-convert.md). Su nombre es `HttpError` y su mensaje `An unexpected error occurred`, salvo que des otros.

<a id="http-error"></a>
## `HttpError`

La clase base se puede usar directamente, como `new HttpError(status, message, options)` o `new HttpError(status, options)`. El estado por defecto es 500, y un valor fuera del rango de 300 a 599 pasa a ser 500.

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { HttpError, NotFound, createError } from 'http-response-client';

const error = new NotFound('User 42 does not exist');

assert.ok(error instanceof NotFound);
assert.ok(error instanceof HttpError);
assert.equal(error.status, 404);
assert.equal(error.name, 'NotFound');
assert.equal(createError(499).name, 'HttpError');
assert.equal(new HttpError(200).status, 500);
```

<a id="members"></a>
### Miembros de instancia

| Miembro | Tipo | Contenido |
| --- | --- | --- |
| `status` | `number` | Código de estado de la respuesta. |
| `statusCode` | `number` | El mismo valor que `status`. |
| `name` | `string` | Nombre del error. |
| `message` | `string` | Mensaje del error. |
| `code` | `string \| undefined` | Código de la aplicación. |
| `details` | `unknown` | Información adicional, enviada solo cuando el error se expone. |
| `params` | `unknown` | Valores que describen este caso, enviados solo cuando el error se expone. |
| `headers` | `HttpHeaders` | Cabeceras de la respuesta, con los nombres en minúsculas. |
| `expose` | `boolean` | Si se envían el mensaje, los detalles, los parámetros y las extensiones. |
| `type` | `string \| undefined` | URI del tipo de problema. |
| `title` | `string \| undefined` | Título del problema. |
| `instance` | `string \| undefined` | URI de la instancia del problema. |
| `extensions` | `Record<string, unknown> \| undefined` | Miembros adicionales del problema. |
| `cause` | `unknown` | Motivo subyacente. Nunca se envía. |
| `remote` | `RemoteResponse \| undefined` | Lo que respondió otro servicio, en los errores que lee el [cliente](client.md). No es enumerable. |
| `stack` | `string \| undefined` | Traza de la pila. Nunca se envía. |
| `toJSON()` | `ProblemDocument` | El [documento de problema](problem-document.md) público, así que `JSON.stringify(error)` lo devuelve. |

<a id="static-members"></a>
### Miembros estáticos

Cada clase de estado tiene un `status` estático con su código, como `NotFound.status`. Para saber si un valor desconocido es un error de esta librería, usa [`isHttpError`](create-and-convert.md), que reconoce también los errores de otra copia del paquete.
