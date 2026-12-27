import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { renderError } from "http-response-client";
import { prismaErrors } from "http-response-client/prisma";

const require = createRequire(import.meta.url);
const { version } = require("@prisma/client/package.json");
const major = Number(version.split(".")[0]);
const marker = "s3cr3tmarker";

const schema = `
generator client {
    provider = "prisma-client-js"
}

datasource db {
    provider = "sqlite"
    ${major < 7 ? 'url      = "file:./compat.db"' : ""}
}

model Author {
    id      Int      @id @default(autoincrement())
    email   String   @unique
    profile Profile?
    books   Book[]
}

model Profile {
    id       Int    @id @default(autoincrement())
    author   Author @relation(fields: [authorId], references: [id])
    authorId Int    @unique
}

model Book {
    id       Int    @id @default(autoincrement())
    author   Author @relation(fields: [authorId], references: [id])
    authorId Int
}
`;

const tables = [
    "DROP TABLE IF EXISTS Book",
    "DROP TABLE IF EXISTS Profile",
    "DROP TABLE IF EXISTS Author",
    "CREATE TABLE Author (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE)",
    `CREATE TABLE Profile (id INTEGER PRIMARY KEY AUTOINCREMENT,
        authorId INTEGER NOT NULL UNIQUE REFERENCES Author(id) ON DELETE RESTRICT)`,
    `CREATE TABLE Book (id INTEGER PRIMARY KEY AUTOINCREMENT,
        authorId INTEGER NOT NULL REFERENCES Author(id) ON DELETE RESTRICT)`,
];

async function connect(url) {
    const { PrismaClient } = require("@prisma/client");
    if (major < 7) return new PrismaClient({ datasources: { db: { url } } });
    const { PrismaLibSql } = require("@prisma/adapter-libsql");
    return new PrismaClient({ adapter: new PrismaLibSql({ url }) });
}

const failureOf = async (run) => {
    try {
        await run();
    } catch (error) {
        return error;
    }
    return assert.fail("the query did not fail");
};

describe(`Prisma Client ${version}`, () => {
    let client;

    before(async () => {
        writeFileSync("schema.prisma", schema);
        const cli = require.resolve("prisma/build/index.js");
        execFileSync(process.execPath, [cli, "generate", "--schema", "schema.prisma"], {
            stdio: "pipe",
        });
        client = await connect("file:./compat.db");
        for (const statement of tables) await client.$executeRawUnsafe(statement);
        await client.author.create({
            data: { email: `${marker}@example.com`, profile: { create: {} } },
        });
        await client.book.create({ data: { authorId: 1 } });
    });

    after(async () => {
        await client?.$disconnect();
    });

    const cases = {
        "a repeated unique value": [
            () => client.author.create({ data: { email: `${marker}@example.com` } }),
            409,
            "UNIQUE_CONSTRAINT",
        ],
        "a foreign key that does not exist": [
            () => client.book.create({ data: { authorId: 99 } }),
            409,
            "FOREIGN_KEY_CONSTRAINT",
        ],
        "the deletion of a referenced record": [
            () => client.author.delete({ where: { id: 1 } }),
            409,
            "FOREIGN_KEY_CONSTRAINT",
        ],
        "an update of a missing record": [
            () => client.author.update({ where: { id: 99 }, data: { email: "x" } }),
            404,
            "RECORD_NOT_FOUND",
        ],
        "a required record that is missing": [
            () => client.author.findUniqueOrThrow({ where: { id: 99 } }),
            404,
            "RECORD_NOT_FOUND",
        ],
        "a connection to a missing record": [
            () => client.book.create({ data: { author: { connect: { id: 99 } } } }),
            404,
            "RECORD_NOT_FOUND",
        ],
        "a broken required relation": [
            () =>
                client.author.update({ where: { id: 1 }, data: { profile: { disconnect: true } } }),
            409,
            "RELATION_CONSTRAINT",
        ],
    };

    for (const [name, [run, status, code]] of Object.entries(cases)) {
        test(`answers ${status} for ${name}`, async () => {
            const error = await failureOf(run);
            const rendered = renderError(error, { map: prismaErrors() });
            const body = JSON.parse(rendered.body);

            assert.equal(rendered.status, status, `${error.code} ${error.message}`);
            assert.equal(body.code, code);
            for (const secret of [marker, "Author", "Book", "email", "authorId"]) {
                assert.ok(!rendered.body.includes(secret), secret);
            }
        });
    }

    test("leaves an invalid query to the hidden 500", async () => {
        const error = await failureOf(() => client.author.create({ data: {} }));
        const rendered = renderError(error, { map: prismaErrors() });

        assert.equal(error.name, "PrismaClientValidationError");
        assert.equal(rendered.status, 500);
    });

    const driverOpens = major >= 7 && "the driver adapter opens SQLite and throws its own error";

    test("answers 503 when the database cannot be opened", { skip: driverOpens }, async () => {
        let other;
        const error = await failureOf(async () => {
            other = await connect("file:./missing/folder/compat.db");
            await other.author.count();
        });
        await other?.$disconnect();
        const rendered = renderError(error, { map: prismaErrors({ retryAfter: 5 }) });

        assert.equal(rendered.status, 503, `${error.name} ${error.code} ${error.message}`);
        assert.equal(rendered.headers["retry-after"], "5");
        assert.ok(!rendered.body.includes("compat.db"));
    });
});
