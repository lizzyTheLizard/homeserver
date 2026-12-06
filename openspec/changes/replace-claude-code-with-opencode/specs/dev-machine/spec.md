## MODIFIED Requirements

### Requirement: The development machine serves the browser-based development interfaces

The development machine SHALL serve a browser-based code server on port 8080 and the opencode web interface on port 4096, each reached through the reverse proxy on the deployment's development hostname. The opencode web server SHALL run as an always-on service of the machine, working on the repository checkout in the development home. The Storybook SHALL be reachable on its proxied port while a developer runs it. The machine SHALL NOT run Claude Code.

#### Scenario: Code server is served
- **WHEN** a developer opens the code server through the proxy
- **THEN** it is served from the development machine

#### Scenario: Agent web interface is served
- **WHEN** a developer opens the opencode web interface through the proxy
- **THEN** it is served from the development machine and operates on the repository checkout in the development home

#### Scenario: Agent web interface survives a crash
- **WHEN** the opencode web server process exits
- **THEN** the machine restarts it

#### Scenario: Storybook is reachable while running
- **WHEN** a developer starts the Storybook in the machine
- **THEN** the proxy publishes it on the Storybook port

## REMOVED Requirements

### Requirement: Remote Control sessions each get their own worktree
**Reason**: Claude Code Remote Control is replaced by opencode, whose web interface works in the single checkout and has no per-session worktree spawning.
**Migration**: Developers who want parallel branches create worktrees by hand with `git worktree add`; keep them outside the checkout in `~/worktrees/<name>`.
