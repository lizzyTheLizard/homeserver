# infrastructure/reverse-proxy Specification

## Purpose

Defines how the stack is published: nginx as the TLS entrypoint and router for the public hostnames and ports, the basic-auth proxy in front of internal tools, the automatic certificates, and the authoritative DNS zone.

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
nginx SHALL terminate TLS with a certificate per hostname and route `www.gutschi.site` to the web application, `wichteln.gutschi.site` to Wichteln, `auth.gutschi.site` to Casdoor and `dev.gutschi.site` to the development machine's application, forwarding the original host, client address and protocol and WebSocket upgrades.

#### Scenario: Public hostname reaches its service
- **WHEN** a request arrives over HTTPS for one of these hostnames
- **THEN** nginx forwards it to that hostname's service with the original host and client address headers

#### Scenario: WAHA has no public route
- **WHEN** a client requests WAHA, its dashboard or its API through the public entrypoint
- **THEN** no route exists for it

### Requirement: Streamed answers and long connections are not cut
nginx SHALL allow a read and send timeout of 600 seconds on the web application and development application hostnames so slow streamed chat answers complete, and 86400 seconds without response buffering on the ports for the code server and opencode so idle WebSocket connections stay open.

#### Scenario: A slow chat answer completes
- **WHEN** the web application's streamed answer is silent for several minutes
- **THEN** nginx keeps the connection open

#### Scenario: An idle WebSocket stays open
- **WHEN** a WebSocket to the opencode port or code-server port is idle for several minutes
- **THEN** nginx does not drop it

### Requirement: Internal tools are gated by basic auth behind the auth proxy
The log viewer (`logs.gutschi.site:443`) and the database viewer (`www.gutschi.site:8443`) SHALL require the administrative credential; the code server (`dev.gutschi.site:8443`) and Storybook (`dev.gutschi.site:8445`) SHALL require the development credential. The auth proxy SHALL derive password hashes from the configured passwords at start and SHALL NOT have a credential in its configuration file.

#### Scenario: Admin tools require the administrative credential
- **WHEN** a client opens the log viewer or the database viewer
- **THEN** the administrative credential is required

#### Scenario: Development tools require the development credential
- **WHEN** a client opens the code server or Storybook
- **THEN** the development credential is required

#### Scenario: Credentials come from configuration
- **WHEN** the auth proxy starts
- **THEN** it hashes the configured administrative and development passwords and uses them

### Requirement: The opencode web interface is proxied on its own port without the auth proxy
nginx SHALL publish the opencode web interface on port 8444 of the development hostname over TLS and forward it directly to the development machine, bypassing the auth proxy, which has no route for it. The development machine SHALL itself require basic auth with the user `opencode` and the development password.

#### Scenario: Opencode is reached on its port
- **WHEN** a developer opens the development hostname on port 8444 with the user `opencode` and the development password
- **THEN** the opencode web interface is served

#### Scenario: Auth proxy is not in the path
- **WHEN** a request for port 8444 is forwarded
- **THEN** it reaches the development machine directly

### Requirement: Certificates are issued and renewed automatically
A certificate client SHALL check for renewal every twelve hours and nginx SHALL reload its configuration every six hours so renewed certificates take effect without a manual restart. Certificates SHALL be issued by Let's Encrypt for each published hostname through the webroot challenge.

#### Scenario: Renewed certificate is picked up
- **WHEN** the certificate client renews a certificate
- **THEN** nginx serves the renewed certificate within six hours without a manual restart

#### Scenario: Auth hostname certificate is renewed
- **WHEN** the certificate for `auth.gutschi.site` approaches expiry
- **THEN** it is renewed through the webroot challenge like every other hostname

### Requirement: DNS is served authoritatively and non-recursively for the zone
The stack SHALL run an authoritative, non-recursive name server for `gutschi.site` whose records for `ns`, `dev`, `logs`, `www`, `wichteln` and `auth` point at the host address substituted at start-up. The generated zone file SHALL be world-readable.

#### Scenario: Zone answers authoritatively
- **WHEN** a client queries `www`, `dev`, `logs`, `wichteln` or `auth` in the zone
- **THEN** the name server answers authoritatively with the host's address

#### Scenario: Recursion is refused
- **WHEN** a client asks the name server to resolve a name outside its zone
- **THEN** it is not resolved recursively

#### Scenario: The generated zone file is readable
- **WHEN** the name server container starts and generates the zone file
- **THEN** it loads the zone without a permission error

### Requirement: The zone authorises Brevo and the existing mail provider
The zone SHALL publish a single SPF record that includes the existing mail provider and Brevo and ends with `-all`, the two Brevo DKIM records, and a Brevo verification record whose value comes from the environment at start-up. The MX and DMARC records SHALL stay unchanged.

#### Scenario: SPF allows Brevo and the existing provider
- **WHEN** a receiver queries the TXT records of the apex
- **THEN** one SPF record includes both providers and ends with `-all`

#### Scenario: DKIM and verification are published
- **WHEN** Brevo queries the DKIM names or the apex verification record
- **THEN** the name server answers with the Brevo records, the verification value being the configured one

### Requirement: Certificate issuance is restricted to Let's Encrypt
The zone SHALL publish CAA records that allow only Let's Encrypt to issue certificates and wildcard certificates for the domain.

#### Scenario: CAA restricts issuers
- **WHEN** a certificate authority queries the CAA records of the apex
- **THEN** only `letsencrypt.org` is allowed to issue and issue wildcards
