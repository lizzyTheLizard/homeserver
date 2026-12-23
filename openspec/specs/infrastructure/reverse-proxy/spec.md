# infrastructure/reverse-proxy Specification

## Purpose

Defines how the stack is published: nginx as the TLS entrypoint and router for the public hostnames and ports, VoidAuth group checks in front of the internal tools, the automatic certificate renewal, and the authoritative DNS zone served by a name server.

## Requirements

### Requirement: nginx redirects plain HTTP and serves ACME and health

nginx SHALL answer plain HTTP on port 80 for the published hostnames by serving the ACME challenge from the shared webroot, answering `/health` with `ok`, and redirecting every other request to HTTPS with status 301.

#### Scenario: Plain HTTP is redirected

- **WHEN** a request arrives over plain HTTP that is not an ACME challenge or the health endpoint
- **THEN** it is redirected to the same URL over HTTPS

#### Scenario: ACME challenge is served

- **WHEN** the certificate authority requests an ACME challenge over plain HTTP
- **THEN** nginx serves it from the shared webroot

### Requirement: Public hostnames are routed to their services over TLS

nginx SHALL terminate TLS with a certificate per hostname and route `www.gutschi.site` to the web application, `wichteln.gutschi.site` to Wichteln, `auth.gutschi.site` to VoidAuth and `dev.gutschi.site` to the development machine's application, forwarding the original host, client address and protocol and WebSocket upgrades.

#### Scenario: Public hostname reaches its service

- **WHEN** a request arrives over HTTPS for one of these hostnames
- **THEN** nginx forwards it to that hostname's service with the original host and client address headers

### Requirement: Slow streams and idle WebSockets stay open

nginx SHALL keep slow streamed answers of `www.gutschi.site` and `dev.gutschi.site`, and idle WebSocket connections on the ports for the code server and opencode, open long enough that they are not cut.

#### Scenario: A slow chat answer completes

- **WHEN** the web application's streamed answer is silent for several minutes
- **THEN** nginx keeps the connection open

#### Scenario: An idle WebSocket stays open

- **WHEN** a WebSocket to the opencode port or code-server port is idle for several minutes
- **THEN** nginx does not drop it

### Requirement: Certificates are renewed automatically

A certificate client SHALL check for renewal regularly through the webroot challenge and nginx SHALL reload its configuration regularly so renewed certificates take effect without a manual restart. The first issuance of a certificate for a hostname is manual.

#### Scenario: Renewed certificate is picked up

- **WHEN** the certificate client renews a certificate
- **THEN** nginx serves the renewed certificate without a manual restart

#### Scenario: A new hostname needs a manual issuance

- **WHEN** a new published hostname has no certificate yet
- **THEN** its certificate has to be issued manually once before nginx can serve it

### Requirement: DNS is served authoritatively and non-recursively for the domain

The stack SHALL run an authoritative, non-recursive name server for `gutschi.site` whose records for `ns`, `dev`, `logs`, `www`, `wichteln` and `auth` point at the host address substituted at start-up.

#### Scenario: Zone answers authoritatively

- **WHEN** a client queries `www`, `dev`, `logs`, `wichteln` or `auth` in the zone
- **THEN** the name server answers authoritatively with the host's address

#### Scenario: Recursion is refused

- **WHEN** a client asks the name server to resolve a name outside its zone
- **THEN** it is not resolved recursively

### Requirement: The zone authorises Brevo and Outlook

The zone SHALL publish a single SPF record that includes Outlook and Brevo and ends with `-all`, the two Brevo DKIM records, and a Brevo verification record whose value comes from the environment at start-up. The MX record and the `autodiscover` CNAME SHALL point to Outlook, and the DMARC record SHALL quarantine mail that fails the checks and send its reports to addresses of the zone's own domain.

#### Scenario: SPF allows Brevo and Outlook

- **WHEN** a receiver queries the TXT records of the apex
- **THEN** one SPF record includes both providers and ends with `-all`

#### Scenario: Mail routing points to Outlook

- **WHEN** a client queries the MX record or `autodiscover` of the zone
- **THEN** both point to Outlook

#### Scenario: DKIM and verification are published

- **WHEN** Brevo queries the DKIM names or the apex verification record
- **THEN** the name server answers with the Brevo records, the verification value being the configured one

### Requirement: Certificate issuance is restricted to Let's Encrypt

The zone SHALL publish CAA records that allow only Let's Encrypt to issue certificates and wildcard certificates for the domain.

#### Scenario: CAA restricts issuers

- **WHEN** a certificate authority queries the CAA records of the apex
- **THEN** only `letsencrypt.org` is allowed to issue and issue wildcards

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
