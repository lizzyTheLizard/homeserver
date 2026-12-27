# Proposal

## Why

In the development machine `/tmp/opencode` belongs to `root`, so `opencode`, which runs as `dev`, cannot write to it, although `AGENTS.md` tells agents to use it for temporary files. The directory is created during the image build, evidently by the global `npm install` that runs as `root` (its timestamp matches the installed `opencode` binary).

## What Changes

- The development machine image hands `/tmp/opencode` to the `dev` user, so it is writable in every newly created container.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `dev-machine`: adds the requirement that the development user can write to the agent's temporary directory.

## Impact

- `services/dev-machine/Dockerfile` only.
- Takes effect when the rebuilt image is deployed and the container is recreated.
