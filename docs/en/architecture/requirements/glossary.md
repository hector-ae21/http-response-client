---
title: Glossary
description: One meaning for each term that the architecture pages use.
---

The architecture pages use each term with this meaning only.

| Term | Meaning |
| --- | --- |
| Adapter | Part of the library that connects one framework: it converts its errors, and writes the response |
| Catalog | Errors that an application declares once, by code |
| Code | Name that the application gives to an error, such as `USER_NOT_FOUND`. It is not the status |
| Exposed error | Error whose message, details, params and extensions are sent |
| Hidden error | Error that is answered with the default message of its status only |
| Factory | Function of a catalog that creates and recognizes the errors of one code |
| Mapper | Function of the `map` option that turns a thrown value into an HTTP error, or returns nothing |
| Params | Values that describe one occurrence of an error. They are public when the error is exposed |
| Problem document | Public JSON of an error, as in RFC 9457 |
| Remote response | What another service answered, kept by an error read from it |
| Forward | Decide that the error of another service is also the answer for the own caller |
