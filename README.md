# Gutschi.site

A personal, self-hosted multi-service application on a home server. Each service has its own container image and pipeline; they share one PostgreSQL database and live in one pnpm workspace.

| Service                                        | What it is                                                                                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| [`services/web`](services/web)                 | Next.js portal: Cash, CoEditor, Admin and the Startpage with the assistant and WhatsApp                                                    |
| [`services/wichteln`](services/wichteln)       | Standalone Secret Santa app                                                                                                                |
| [`services/backup`](services/backup)           | Nightly production database dump with OneDrive upload                                                                                      |
| [`services/dev-machine`](services/dev-machine) | Development container: VS Code, opencode, Storybook, SSH                                                                                   |
| [`infrastructure`](infrastructure)             | docker-compose stack, reverse proxies, DNS and certificates ([how it works](infrastructure/README.md), [manual](infrastructure/manual.md)) |

## Getting started

Develop on the `dev-machine` container (see its [README](services/dev-machine/README.md) for how to connect). The repository and the dev database are already there:

```bash
pnpm install
cp infrastructure/env.example services/.env   # then fill in the values
pnpm dev                                      # web :3000, wichteln :3001, backup service
```

## Commands

| Command                                   | Description                                          |
| ----------------------------------------- | ---------------------------------------------------- |
| `pnpm dev`                                | Run all services as local processes                  |
| `pnpm build`                              | Build all packages                                   |
| `pnpm test`                               | Run all tests                                        |
| `pnpm lint`                               | Lint and format all packages (`lint:ci` only checks) |
| `pnpm --filter @homeserver/web storybook` | Storybook on port 6006                               |

## Documentation

- Per-service details: the READMEs linked above.
- Operations: [`infrastructure/manual.md`](infrastructure/manual.md).
- Changes are spec-driven with [OpenSpec](https://github.com/Fission-AI/OpenSpec): [`openspec/specs`](openspec/specs/README.md) describes the system, [`AGENTS.md`](AGENTS.md) the workflow and conventions for agents.

## License

Private — all rights reserved.
