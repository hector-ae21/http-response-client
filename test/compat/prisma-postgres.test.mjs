import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { renderError } from "http-response-client";
import { prismaErrors } from "http-response-client/prisma";

const require = createRequire(import.meta.url);
const { version } = require("@prisma/client/package.json");

const schema = `
generator client {
    provider = "prisma-client-js"
}

datasource db {
    provider = "postgresql"
}

model Author {
    id Int @id
}
`;

test(`Prisma Client ${version} answers 503 without a PostgreSQL server`, async () => {
    writeFileSync("schema.prisma", schema);
    const cli = require.resolve("prisma/build/index.js");
    execFileSync(process.execPath, [cli, "generate", "--schema", "schema.prisma"], {
        stdio: "pipe",
    });
    const { PrismaClient } = require("@prisma/client");
    const { PrismaPg } = require("@prisma/adapter-pg");
    const connectionString = "postgresql://user:password@127.0.0.1:1/database";
    const client = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
    const error = await client.author.count().then(assert.fail, (failure) => failure);
    await client.$disconnect();
    const rendered = renderError(error, { map: prismaErrors() });

    assert.equal(rendered.status, 503, `${error.name} ${error.code}`);
    assert.equal(JSON.parse(rendered.body).code, "DATABASE_UNAVAILABLE");
    assert.ok(!rendered.body.includes("127.0.0.1"));
});
