---
title: Seguridad
description: Qué considerar antes de que un error salga del servidor.
nav: Resumen de seguridad
---

La librería controla lo que dice una respuesta de error. No sustituye la seguridad de tu
aplicación.

<a id="protects"></a>
## Qué protege la librería

- El mensaje de un error del servidor, o de un error desconocido, no se envía. Tampoco las
  trazas ni las causas.
- Un objeto simple lanzado, como un JSON analizado, no puede elegir estado, mensaje ni cabecera.
- Una propiedad `status` o `statusCode` por sí sola no es de fiar.
- Las cabeceras de un error se comprueban antes de escribirlas: se descartan los nombres y
  valores no válidos, y `Location` se codifica con porcentajes.
- Un error leído de otro servicio se responde como un 502 oculto, salvo que lo reenvíes con
  `forward`.
- El cliente lee un cuerpo limitado y elimina las claves `__proto__`, `constructor` y
  `prototype`.

<a id="limits"></a>
## Qué no hace

- No autentica, no autoriza ni limita peticiones.
- No filtra los valores que pones en un error.
- No censura tus registros. `onError` recibe el error original.
- El cliente no fija ningún tiempo límite. Da una señal a cada petición.

<a id="trust"></a>
## La confianza en ambos lados

**Servidor.** Trata como público todo valor que llegue a un error, salvo que el error esté
oculto. `schemaErrors` no puede saber de dónde viene un error de validación: un esquema que falla
con tus propios datos también se convierte en un 4xx. Usa `validate` para los datos de la
petición. Un identificador tomado de una cabecera de la petición para `requestId` lo elige quien
llama.

**Cliente.** Lo que envía un servidor no es de fiar. Comprueba `params` con una guarda, no
combines `remote.body` en profundidad con tus objetos, y no sigas `Location` ni `instance` sin
comprobarlos. `maxBodySize` no limita un cuerpo que tu cliente HTTP ya ha leído.

<a id="private-data"></a>
## Deja fuera los datos privados

- `code`, `type`, `title`, `instance`, `requestId` y `headers` se envían incluso cuando un error
  está oculto.
- Los `params` de un catálogo son públicos, y los errores de catálogo se exponen sea cual sea su
  estado.
- Los mensajes de validación se envían. Algunas librerías citan el valor recibido: define tus
  propios mensajes para los campos privados.
- Un formato propio recibe los mensajes ocultos. Comprueba `expose` antes de escribirlos.
- No uses `expose: true` en producción.
- No envíes `toProblem(error)` ni `JSON.stringify(error)` para un error leído de otro servicio.

Consulta las [reglas de exposición](../reference/exposing-rules.md) para ver la tabla completa.

<a id="headers"></a>
## Cabeceras

Las cabeceras de un error se envían incluso cuando está oculto. Eso incluye las de un error de
`http-errors` o de Boom, también `Set-Cookie`. La página del
[documento de problema](../reference/problem-document.md) enumera las cabeceras que se ignoran o
se quitan.

<a id="affected-versions"></a>
## Versiones afectadas

Las versiones de la 2.1.0 a la 2.4.0 tienen estos problemas. Actualiza a la 2.5.0 o a la 3.x si
alguno te afecta.

| Versiones | Problema |
| --- | --- |
| 2.1.0 a 2.4.0 | Un objeto simple lanzado, como el cuerpo analizado de otro servicio, podía tomarse por un error de `http-errors` o de Boom. Elegía el estado, el mensaje enviado y las cabeceras de la respuesta, incluido `Set-Cookie`. |
| 2.3.0 a 2.4.0 | Un objeto simple podía tomarse además por un error de Fastify, eligiendo el estado y el mensaje. |
| 2.4.0 | `schemaErrors` tomaba un objeto simple por un error de validación. |
| 2.3.0 a 2.4.0 | El filtro de Nest enviaba al cliente WebSocket un `Error` envuelto en una `WsException` con todas sus propiedades enumerables, como la configuración de la petición y la cabecera `Authorization` de un error de un cliente HTTP. |
| 2.1.0 a 2.4.0 | Un error de otro servicio lanzado por Wreck transmitía su estado y su frase de estado. |
| 2.1.0 a 2.4.0 | Una respuesta con una cabecera `Trailer` o con un mensaje de estado no válido hacía que el manejador lanzara, lo que podía terminar el proceso de un servidor `node:http`. |
| 2.3.0 a 2.4.0 | Un valor lanzado con un getter que lanza, o un Proxy revocado, podía hacer que un manejador se rechazara en lugar de responder. |
| 2.3.0 a 2.4.0 | El manejador de Fastify enumeraba todos los fallos de una validación, sin límite. |

```console
npm install http-response-client@^3
```

Actualizar a la 3.x requiere cambios en el código. Consulta la
[actualización](../releases/upgrading.md).

<a id="supported-versions"></a>
## Versiones con soporte

| Versión | Con soporte |
| --- | --- |
| 3.x | Sí |
| 2.5.x | Solo correcciones de seguridad |
| Anteriores | No |

<a id="report"></a>
## Informar de una vulnerabilidad

No abras una incidencia pública. Infórmala mediante la
[notificación privada de vulnerabilidades de GitHub](https://github.com/hector-ae21/http-response-client/security/advisories/new),
con la versión afectada, una forma de reproducirla y el impacto que ves.
