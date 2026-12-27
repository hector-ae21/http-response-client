# Contributing to http-response-client

Thank you for your interest in contributing to http-response-client! We welcome contributions from the community.

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/YOUR_USERNAME/http-response-client.git`
3. Create a new branch: `git checkout -b feature/your-feature-name`
4. Make your changes
5. Commit your changes: `git commit -m "Add your feature"`
6. Push to your fork: `git push origin feature/your-feature-name`
7. Create a Pull Request

## Development Setup

### Prerequisites
- Node.js 20 or later
- npm (comes with Node.js)

### Installation
```bash
npm install
```

### Checks
```bash
npm run verify
```

It runs the format check, the linter, the type check, the build and the tests with coverage.
`npm run format` fixes the format. The tests run against the built output: run
`npm run build` before `npm test`.

The main tests use the maintained versions of each framework, listed in `devDependencies`. Earlier
versions are tested apart: their exact versions are in `test/compat/versions.json`, which is not a
manifest, so that they are not installed in the repository.

```bash
npm run test:compat
npm run test:compat -- nest10
```

The command builds the package, installs it with each set of versions in a temporary directory, runs
the same tests against it and removes the directory.

`test/contract/` holds the cases that every adapter must answer in the same way.

### Project Structure
```
http-response-client/
├── src/
│   ├── index.ts             # Main entry point
│   ├── core/                # Errors, conversion and rendering; no Node.js APIs
│   ├── client/              # Reads errors from responses; no Node.js APIs
│   ├── express/             # Express adapter
│   ├── fastify/             # Fastify adapter
│   ├── nest/                # NestJS adapter
│   ├── hono/                # Hono adapter
│   ├── fetch/               # Fetch and Next.js adapter; no Node.js APIs
│   ├── koa/                 # Koa adapter
│   ├── hapi/                # hapi adapter
│   ├── h3/                  # h3 and Nitro adapter
│   ├── elysia/              # Elysia adapter
│   ├── sveltekit/           # SvelteKit adapter
│   ├── lambda/              # AWS Lambda adapter
│   ├── openapi/             # OpenAPI descriptions of problems and catalogs
│   ├── testing/             # Assertion of problem responses
│   ├── node/                # node:http adapter and shared response writing
│   ├── types/               # Shared types
│   ├── errors/              # Re-exports that keep the lib/errors paths
│   └── middlewares/         # Deprecated errorCatcher
├── types/                   # Types kept for earlier imports
├── examples/                # One runnable server for each framework
├── test/
├── lib/                     # ES modules (generated)
└── cjs/                     # CommonJS (generated)
```

## Coding Guidelines

- TypeScript, ES modules, formatted with Prettier.
- TSDoc comments only; shared types go in `src/types/`.
- `src/core/`, `src/client/`, `src/fetch/` and `src/hono/` use only web-standard APIs.

### Naming Conventions
- Classes: PascalCase (e.g., `NotFound`)
- Functions: camelCase (e.g., `createError`)
- Files: kebab-case (e.g., `not-found.ts`)

### Error Classes
To add an error class:
1. Add its status to `src/core/definitions.ts`.
2. Declare the class in the file of its family: `client-errors.ts`, `redirect-errors.ts` or
   `server-errors.ts`.
3. Add the re-export file under `src/errors/` and list it in the index of its folder.
4. Update the tests and the documentation.

```typescript
/** 404 Not Found. */
export class NotFound extends errorClass(404) {}
```

## Pull Request Process

1. Update the README.md with details of changes if applicable
2. Update the CHANGELOG.md following the existing format
3. Ensure the checks pass: `npm run verify`
4. The PR will be reviewed by maintainers
5. Once approved, it will be merged

## CI/CD Pipeline

When a change to `src/`, `types/`, `package.json` or `package-lock.json` reaches `main`, the
publishing workflow runs the checks and, if the version is new, publishes it to npm and creates
its git tag.

**Note**: Run `npm run verify` locally before opening a pull request.

## Versioning

This project follows [Semantic Versioning](https://semver.org/):
- **MAJOR** version: Incompatible API changes
- **MINOR** version: Backward-compatible functionality additions
- **PATCH** version: Backward-compatible bug fixes

## Releasing

Releases are automated through GitHub Actions:
1. Update the version in `package.json`
2. Update the `CHANGELOG.md` with the new version
3. Merge the pull request into `main`
4. The CI/CD pipeline runs the checks and, if the version is new, publishes to npm and creates
   the git tag

## Questions?

If you have any questions, please:
- Open an issue with the "question" label
- Check existing issues for similar questions
- Review the README.md documentation

## Code of Conduct

### Our Pledge
We are committed to providing a welcoming and inspiring community for all.

### Our Standards
- Be respectful and inclusive
- Accept constructive criticism gracefully
- Focus on what is best for the community
- Show empathy towards other community members

Thank you for contributing to http-response-client!

