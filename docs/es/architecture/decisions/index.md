---
title: Decisiones
description: Las decisiones que dan forma a http-response-client, cada una con su contexto, sus consecuencias y su evidencia.
---

Cada registro dice cuál es la situación, qué se decidió, qué consecuencias tiene y dónde puedes
verlo. Todas están en vigor en `3.1.0`.

| Decisión | Desde |
| --- | --- |
| [Responder con la RFC 9457 por defecto](#rfc-9457-by-default) | `2.1.0` |
| [Reconocer los errores por una marca, no con `instanceof`](#brand-instead-of-instanceof) | `2.1.0` |
| [Ocultar el mensaje desde 500](#hidden-from-500) | `2.1.0` |
| [Responder 502 a los errores de otros servicios](#upstream-errors-as-502) | `2.2.0` |
| [No tener dependencias en tiempo de ejecución](#no-runtime-dependencies) | `3.0.0` |
| [Comprobar todos los adaptadores con un solo contrato](#one-contract-for-every-adapter) | `2.3.0` |

<a id="rfc-9457-by-default"></a>
## Responder con la RFC 9457 por defecto

**Contexto.** Cada framework tiene su propio cuerpo de error, así que un cliente tiene que saber
sobre qué funciona el servidor. La RFC 9457 define un documento JSON para los errores, con su
propio tipo de contenido y espacio para más miembros.

**Decisión.** Todos los adaptadores responden con un documento de problema. Los miembros `code`,
`details`, `params` y `requestId` se añaden a los estándar. El cuerpo anterior,
`{ name, message }`, y un formato propio son opciones.

**Consecuencias.**

- Un solo cliente lee los errores de todos los adaptadores.
- Los miembros añadidos tienen nombres reservados, en una sola lista que comparten el servidor
  y el cliente: `extensions` no puede sustituirlos.
- Una API que ya ha publicado otra estructura tiene que definir la opción `format`.

**Evidencia.** [`src/core/problem.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/problem.ts);
[`src/core/reserved-members.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/reserved-members.ts);
[`test/core.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs), "renders the problem format by default".

<a id="brand-instead-of-instanceof"></a>
## Reconocer los errores por una marca

**Contexto.** Un proceso puede tener más de una copia del paquete: sus dos compilaciones o dos
versiones instaladas. Cada copia tiene sus propias clases, e `instanceof` es falso entre ellas.

**Decisión.** El prototipo de `HttpError` lleva un símbolo del registro global,
`Symbol.for('http-response-client.error')`. `isHttpError` y los manejadores buscan ese símbolo.

**Consecuencias.**

- Un error lanzado por una dependencia con su propia copia conserva su estado.
- `instanceof` sigue funcionando dentro de una copia. Entre copias, usa `isHttpError` o el `is` de
  un catálogo.
- JSON no puede llevar un símbolo, así que un objeto obtenido de un JSON nunca pasa por un error.

**Evidencia.** [`src/core/http-error.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/http-error.ts);
[`test/core.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs), "recognises errors by brand", "recognises the
errors of a 2.x copy by their brand".

<a id="hidden-from-500"></a>
## Ocultar el mensaje desde 500

**Contexto.** El mensaje de un error inesperado se escribe para quien desarrolla. Puede nombrar una
tabla, un servidor o un fichero.

**Decisión.** Desde 500, y para todo lo que no sea un error HTTP, la respuesta lleva el mensaje por
defecto del estado. Por debajo de 500 el mensaje se envía, porque dice al consumidor qué tiene que
cambiar. Los errores de un catálogo se exponen con cualquier estado, porque su texto se escribió
para leerse.

**Consecuencias.**

- Olvidarse de tratar un error no lo revela.
- La causa hay que buscarla en el registro, así que una aplicación necesita un `onError`.
- El mensaje de un error 4xx es público. No debe contener datos privados.
- `expose`, en un error o en el manejador, cambia la regla.

**Evidencia.** [`src/core/render.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts);
[`test/core.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs), "exposes errors below 500 only by default",
"never leaks the internals of unknown and server errors".

<a id="upstream-errors-as-502"></a>
## Responder 502 a los errores de otros servicios

**Contexto.** Un error recuperado es un `HttpError` normal. Si se respondiera tal cual, el 404 de un
servicio interno se convertiría en el 404 de tu ruta, con su mensaje.

**Decisión.** Un error con `remote` se responde con un 502 oculto. Para pasarlo, el código tiene que
decirlo con `forward`, que solo copia un error 4xx. Un 401 o un 407 se copia únicamente si está en la
lista, porque las credenciales que fallaron son las de tu servicio.

**Consecuencias.**

- La estructura interna de un sistema es privada por defecto.
- Pasar un error cuesta una línea más, que se puede leer en una revisión.
- Un error 5xx nunca se reenvía, aunque esté en la lista.

**Evidencia.** [`src/core/to-http-error.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/to-http-error.ts),
[`src/core/forward.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/forward.ts);
[`test/catalog.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/catalog.test.mjs), "answers 502 for an error of another
service", "forwards only what is listed".

<a id="no-runtime-dependencies"></a>
## No tener dependencias en tiempo de ejecución

**Contexto.** Una aplicación usa uno o dos de los frameworks que admite el paquete. Hasta la 2.5, el
paquete instalaba Express para todo el mundo.

**Decisión.** El paquete no depende de nada en tiempo de ejecución. Un adaptador describe con sus
propios tipos lo que usa de su framework. Solo `/nest` importa el suyo, como dependencia entre pares
opcional.

**Consecuencias.**

- Instalar el paquete añade un solo paquete.
- El framework es siempre el de tu aplicación, en su versión.
- Un cambio en los tipos de un framework no se ve al compilar el código. Una prueba aparte compila
  cada manejador con los tipos reales.

**Evidencia.** [`package.json`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/package.json);
[`test/package.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/package.test.mjs), "installs no dependency of its own",
"accepts its handlers in the types of each framework".

<a id="one-contract-for-every-adapter"></a>
## Comprobar todos los adaptadores con un solo contrato

**Contexto.** Doce adaptadores prometen la misma respuesta, pero cada uno trata con un framework que
escribe a su manera las cabeceras, las cookies y los cuerpos vacíos.

**Decisión.** Una sola lista de casos se ejecuta contra un servidor real de cada adaptador. Un
adaptador que no puede cumplir un caso tiene que declararlo, con el motivo.

**Consecuencias.**

- Un caso nuevo se comprueba en todos los adaptadores a la vez.
- Una diferencia entre adaptadores queda escrita. En `3.1.0`, hapi declara dos casos que sustituye
  antes de que el adaptador pueda actuar.
- Lo que es particular de un framework sigue necesitando su propio fichero de pruebas.

**Evidencia.** [`test/contract/cases.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/contract/cases.mjs),
[`test/contract/run.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/contract/run.mjs),
[`test/contract/hapi.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/contract/hapi.test.mjs).
