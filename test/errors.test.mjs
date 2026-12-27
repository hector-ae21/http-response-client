import { test } from "node:test";
import assert from "node:assert/strict";
import { STATUS_CODES } from "node:http";
import client from "../lib/index.js";

const expected = {
    MultipleChoice: [300, "MultipleChoice"],
    MovedPermanently: [301, "MovedPermanently"],
    Found: [302, "Found"],
    SeeOther: [303, "SeeOther"],
    NotModified: [304, "NotModified"],
    UseProxy: [305, "UseProxy"],
    TemporaryRedirect: [307, "TemporaryRedirect"],
    PermanentRedirect: [308, "PermanentRedirect"],
    BadRequest: [400, "BadRequest"],
    Unauthorized: [401, "Unauthorized"],
    PaymentRequired: [402, "PaymentRequired"],
    Forbidden: [403, "Forbidden"],
    NotFound: [404, "NotFound"],
    MethodNotAllowed: [405, "MethodNotAllowed"],
    NotAcceptable: [406, "NotAcceptable"],
    ProxyAuthenticationRequired: [407, "ProxyAuthenticationRequired"],
    RequestTimeout: [408, "RequestTimeout"],
    Conflict: [409, "Conflict"],
    Gone: [410, "Gone"],
    LengthRequired: [411, "LengthRequired"],
    PreconditionFailed: [412, "PreconditionFailed"],
    PayloadTooLarge: [413, "PayloadTooLarge"],
    UriTooLong: [414, "UriTooLong"],
    UnsupportedMediaType: [415, "UnsupportedMediaType"],
    RequestedRangeNotSatisfiable: [416, "RequestedRangeNotSatisfiable"],
    ExpectationFailed: [417, "ExpectationFailed"],
    ImATeapot: [418, "IAmATeapot"],
    MisdirectedRequest: [421, "MisdirectedRequest"],
    UnprocessableEntity: [422, "UnprocessableEntity"],
    Locked: [423, "Locked"],
    FailedDependency: [424, "FailedDependency"],
    TooEarly: [425, "TooEarly"],
    UpgradeRequired: [426, "Upgrade Required"],
    PreconditionRequired: [428, "PreconditionRequired"],
    TooManyRequests: [429, "Too Many Requests"],
    RequestHeaderFieldsTooLarge: [431, "RequestHeaderFieldsTooLarge"],
    UnavailableForLegalReasons: [451, "UnavailableForLegalReasons"],
    InternalServerError: [500, "InternalServerError"],
    NotImplemented: [501, "NotImplemented"],
    BadGateway: [502, "BadGateway"],
    ServiceUnavailable: [503, "ServiceUnavailable"],
    GatewayTimeout: [504, "GatewayTimeout"],
    HttpVersionNotSupported: [505, "HttpVersionNotSupported"],
    VariantAlsoNegotiates: [506, "VariantAlsoNegotiates"],
    InsufficientStorage: [507, "InsufficientStorage"],
    LoopDetected: [508, "LoopDetected"],
    NotExtended: [510, "NotExtended"],
    NetworkAuthenticationRequired: [511, "NetworkAuthenticationRequired"],
};

test("lists every exported error", () => {
    assert.deepEqual(Object.keys(client.errors).sort(), Object.keys(expected).sort());
});

for (const [exported, [status, name]] of Object.entries(expected)) {
    test(`${exported} is a ${status} error named ${name}`, () => {
        const error = new client.errors[exported]();

        assert.ok(status in STATUS_CODES);
        assert.equal(error.status, status);
        assert.equal(error.response.name, name);
        assert.equal(error.response.message, error.message);
        assert.equal(client.isHttpError(error), true);
    });
}

test("gives each error its own default message", () => {
    const messages = Object.values(client.errors).map((HttpError) => new HttpError().message);

    assert.equal(new Set(messages).size, messages.length);
    assert.ok(!messages.includes(client.createError(499).message));
});
