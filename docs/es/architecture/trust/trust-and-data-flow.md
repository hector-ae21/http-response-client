---
title: Confianza y flujo de datos
description: Las fronteras entre el consumidor de la API, tu servicio y los servicios a los que llama, y qué cruza cada una.
---

![Diagrama de flujo de datos con el consumidor y otro servicio fuera de la zona de confianza, que contiene la biblioteca, tu código y tu registro](../../../_assets/diagrams/trust-and-data-flow-es.svg)

[Abrir el código PlantUML](../../../_assets/diagrams/sources/trust-and-data-flow-es.puml)

La zona de confianza es tu servicio: tu código, las opciones que das, la biblioteca y tu registro.
El consumidor de la API está fuera, igual que cualquier otro servicio al que llame el tuyo. La
biblioteca se ejecuta dentro de tu proceso y no tiene una frontera propia.

<a id="data-that-crosses-a-boundary"></a>
## Datos que cruzan una frontera

| Dato | Desde | Hacia | Condición |
| --- | --- | --- | --- |
| Estado, `code`, `type`, `title`, `instance`, cabeceras | Tu código | Consumidor de la API | Siempre, también en un error oculto. El formato clásico incluido solo envía el estado, las cabeceras, un nombre y un mensaje |
| Mensaje, `details`, `params`, `extensions` | Tu código | Consumidor de la API | Cuando el error está expuesto |
| Identificador de la petición | La opción `requestId` | Consumidor de la API | Cuando es válido. El formato clásico incluido no lo envía |
| Valor original, con su pila y su causa | Biblioteca | Tu `onError` | Siempre, una vez por cada error |
| Respuesta de otro servicio | Ese servicio | `error.remote` | Hasta el límite de tamaño |
| Error de otro servicio | Tu servicio | Consumidor de la API | Solo un 4xx, y solo mediante `forward` |

Una función `format` propia recibe el error entero. Lo que envía depende de ti: usa su valor
`expose` para decidir.

<a id="what-is-trusted"></a>
## En qué se confía

| Elemento | Se confía en él para | No se confía en él para |
| --- | --- | --- |
| Tu código y tus opciones | Qué es público y cómo se dice | Funcionar sin fallos: una opción que lanza un error no impide la respuesta |
| Un valor lanzado | Su estado, si es un error real de una biblioteca conocida | Su estado, si solo es un objeto que se le parece |
| El consumidor de la API | Nada | Su `Accept-Language` se lee con un límite y solo elige entre tus idiomas |
| Otro servicio | El estado de su respuesta | Su cuerpo, sus cabeceras y los params que envía |

<a id="controls-at-each-boundary"></a>
## Controles en cada frontera

| Frontera | Control |
| --- | --- |
| De tu servicio al consumidor de la API | Mensajes ocultos desde 500, sin pila ni causa, nombres y valores de cabeceras comprobados, `location` codificada |
| De un valor lanzado a la biblioteca | Un objeto obtenido de un JSON no se toma por un error, y un valor cuyos getters fallan se responde con un 500 |
| De otro servicio a tu código | Límites de tamaño y profundidad, miembros comprobados por tipo, nombres peligrosos fuera |
| De otro servicio al consumidor de la API | 502 oculto por defecto. Un 401 o un 407 se reenvía solo si está en la lista |
| De la validación al consumidor de la API | Como máximo 100 problemas por defecto, con textos de hasta 500 caracteres |

<a id="personal-data"></a>
## Datos personales

La biblioteca no guarda nada, pero transporta lo que pones en ella:

- `params` forma parte de la respuesta. No pongas en él lo que el consumidor no pueda ver.
- El mensaje de un problema de validación se envía tal como lo da el esquema.
- `onError` recibe la petición y el error original, que pueden contener tokens o datos personales.
  Elige qué guarda tu registro. Consulta [Registro de errores](../../guides/logging.md).
- `remote` contiene las cabeceras y el cuerpo del otro servicio. No es enumerable, pero un registro
  que lo lea por su nombre los encontrará.

<a id="what-stays-with-you"></a>
## Lo que depende de ti

- Quién puede hacer qué. La biblioteca envía un 401 o un 403, pero no lo decide.
- Adónde lleva una redirección. `location` se codifica, pero su destino no se comprueba, así que no
  lo construyas a partir de la petición sin comprobarlo.
- Lo que dice un catálogo. Sus errores se exponen, también desde 500.

[Seguridad](../../security/index.md) convierte esto en consejos y explica cómo informar de una
vulnerabilidad.

<a id="evidence"></a>
## Evidencia

- Código: [`src/core/problem.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/problem.ts),
  [`src/core/headers.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/headers.ts),
  [`src/core/inspect.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/inspect.ts),
  [`src/core/forward.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/forward.ts)
- [`test/contract/cases.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/contract/cases.mjs): "does not trust a JSON value that
  looks like…", que se ejecuta en todos los adaptadores
- [`test/end-to-end.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/end-to-end.test.mjs): "answers 502 for the error of
  another service and leaks nothing of it"
- [`test/core.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs): "drops unsafe headers and encodes the
  location"
