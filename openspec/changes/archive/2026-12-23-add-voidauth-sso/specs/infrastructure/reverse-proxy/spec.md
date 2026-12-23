# Spec Delta

## MODIFIED Requirements

### Requirement: Public hostnames are routed to their services over TLS

nginx SHALL terminate TLS with a certificate per hostname and route `www.gutschi.site` to the web application, `wichteln.gutschi.site` to Wichteln, `auth.gutschi.site` to VoidAuth and `dev.gutschi.site` to the development machine's application, forwarding the original host, client address and protocol and WebSocket upgrades.

#### Scenario: Public hostname reaches its service

- **WHEN** a request arrives over HTTPS for one of these hostnames
- **THEN** nginx forwards it to that hostname's service with the original host and client address headers

## REMOVED Requirements

### Requirement: Internal tools are gated by basic auth behind the auth proxy

**Reason**: Caddy and the shared administrative and development passwords are replaced by VoidAuth users and groups.
**Migration**: Sign in at VoidAuth as a member of the group `admin` or `dev`.

### Requirement: The opencode web interface is published on its own port

**Reason**: Port 8444 is no longer open and now requires a VoidAuth sign-in.
**Migration**: See the renamed requirement.

## ADDED Requirements

### Requirement: The opencode web interface is published on its own port behind the dev group

nginx SHALL publish the opencode web interface on port 8444 of the development hostname over TLS, forward it to the development machine and let only signed-in members of the group `dev` reach it.

#### Scenario: A developer reaches opencode

- **WHEN** a signed-in member of the group `dev` opens the development hostname on port 8444
- **THEN** the opencode web interface of the development machine is served over TLS

#### Scenario: Opencode is refused without the group

- **WHEN** a visitor who is not signed in, or a user outside the group `dev`, opens port 8444
- **THEN** the opencode web interface is not served; a visitor who is not signed in is sent to the VoidAuth sign-in, a user outside the group is refused

#### Scenario: A client without a browser signs in with basic auth

- **WHEN** a client calls port 8444 with the VoidAuth username and password of a member of the group `dev` as basic auth
- **THEN** the request is forwarded to opencode


### Requirement: Internal tools are gated by VoidAuth groups

nginx SHALL ask VoidAuth before it forwards a request to the log viewer (`logs.gutschi.site:443`), the database viewer (`www.gutschi.site:8443`), the code server (`dev.gutschi.site:8443`) and Storybook (`dev.gutschi.site:8445`). Only signed-in members of the group `admin` SHALL reach the first two and only members of the group `dev` the last two. No other proxy sits in front of these tools.

#### Scenario: An administrator opens an admin tool

- **WHEN** a signed-in member of the group `admin` opens the log viewer or the database viewer
- **THEN** the tool is served

#### Scenario: A developer opens a dev tool

- **WHEN** a signed-in member of the group `dev` opens the code server or Storybook
- **THEN** the tool is served

#### Scenario: A visitor who is not signed in is sent to the sign-in

- **WHEN** a visitor without a session opens one of these tools
- **THEN** they are redirected to the VoidAuth sign-in and, after signing in, return to the tool

#### Scenario: A user in the wrong group is refused

- **WHEN** a signed-in user who is not in the required group opens one of these tools
- **THEN** the tool is not served and the user is told that access is forbidden

#### Scenario: Groups are separate

- **WHEN** a member of only the group `dev` opens the log viewer, or a member of only the group `admin` opens the code server
- **THEN** the request is refused

#### Scenario: The sign-in is shared across the tools

- **WHEN** a user who has signed in for one tool opens another tool they may use
- **THEN** they are not asked to sign in again
