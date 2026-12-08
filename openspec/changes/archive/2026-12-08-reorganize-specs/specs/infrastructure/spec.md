## REMOVED Requirements

### Requirement: The stack runs as one docker-compose project
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: Services wait for the dependencies that must be healthy
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: Every long-running service reports its health
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: The stack keeps its data in named volumes
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: nginx terminates TLS and routes the public hostnames
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: The internal user interfaces are gated by basic auth
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: Certificates are issued and renewed automatically
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: DNS is served authoritatively for the deployment's zone
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: The stack restarts its services automatically
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: The Wichteln app runs as its own internal service
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: Application images are pulled from GHCR
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: Wichteln stores its data in the shared database under a prefix
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: An infrastructure deploy recreates the whole stack
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: External images in the stack are pinned to exact versions
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: The web application is configured for the assistant's external services
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: The zone authorises Brevo to send mail for the domain
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: Casdoor runs as its own internal service
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: Casdoor stores its data in the shared database under a prefix
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: The auth hostname is served by DNS, certificate and nginx
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.

### Requirement: The opencode web interface is proxied on its own port
**Reason**: The capability `infrastructure` is reorganised into `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app` and `infrastructure/dev-process`; this requirement was audited against the code and is either restated there (corrected and merged where needed) or dropped as obsolete.
**Migration**: See the requirements of the new `infrastructure/*` capabilities.
