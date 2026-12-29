---
title: Glosario
description: Un significado para cada término que usan las páginas de arquitectura.
---

Las páginas de arquitectura usan cada término solo con este significado.

| Término | Significado |
| --- | --- |
| Adaptador | Parte de la biblioteca que conecta un framework: convierte sus errores y escribe la respuesta |
| Catálogo | Errores que una aplicación declara una sola vez, por código |
| Código | Nombre que la aplicación da a un error, como `USER_NOT_FOUND`. No es el estado |
| Error expuesto | Error cuyo mensaje, details, params y extensions se envían |
| Error oculto | Error que se responde solo con el mensaje por defecto de su estado |
| Factoría | Función de un catálogo que crea y reconoce los errores de un código |
| Mapeador | Función de la opción `map` que convierte un valor lanzado en un error HTTP, o no devuelve nada |
| Params | Valores que describen un caso concreto de un error. Son públicos cuando el error está expuesto |
| Documento de problema | JSON público de un error, según la RFC 9457 |
| Respuesta remota | Lo que respondió otro servicio, guardado por un error leído de ello |
| Reenviar | Decidir que el error de otro servicio es también la respuesta para el consumidor propio |
