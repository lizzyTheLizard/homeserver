# Spec Delta

## REMOVED Requirements

### Requirement: The opencode web interface is published on its own port behind the dev group

**Reason**: opencode has its own login, a second one at VoidAuth is not wanted.
**Migration**: Sign in with the user `opencode` and the opencode password; delete the ProxyAuth domain for port 8444.

## ADDED Requirements

### Requirement: The opencode web interface is published on its own port with its own login

nginx SHALL publish the opencode web interface on port 8444 of the development hostname over TLS and forward it to the development machine without asking VoidAuth; opencode's own authentication protects it.

#### Scenario: A developer reaches opencode

- **WHEN** a developer without a VoidAuth session opens the development hostname on port 8444
- **THEN** the request is forwarded to opencode without a redirect to `auth.gutschi.site`

#### Scenario: The opencode credentials reach opencode

- **WHEN** a client calls port 8444 with the user `opencode` and the opencode password as basic auth
- **THEN** opencode accepts the request
