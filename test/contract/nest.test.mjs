import { createApplication, platforms, version } from "../support/nest.mjs";
import { contract } from "./run.mjs";

contract(`contract of Nest ${version} on Express`, createApplication);

if (platforms.includes("fastify")) {
    contract(`contract of Nest ${version} on Fastify`, (settings) =>
        createApplication({ ...settings, platform: "fastify", register: "filter" }),
    );
}
