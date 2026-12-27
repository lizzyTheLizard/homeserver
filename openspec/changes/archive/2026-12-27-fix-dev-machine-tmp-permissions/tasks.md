# Tasks

## 1. Image

- [x] 1.1 In step 8 of `services/dev-machine/Dockerfile`, after `useradd`, add `install -d -o dev -g dev /tmp/opencode`, which also takes over a directory already created by an earlier step. Verify in the running machine that the same command turns a `root`-owned scratch directory into one `dev` can write to; the image itself cannot be built there.

## Workflow follow-up

- The pull request pipeline builds the image; after the deploy, check in the recreated container that `touch /tmp/opencode/check` succeeds as `dev`.
