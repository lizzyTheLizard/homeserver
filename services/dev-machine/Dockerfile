FROM ubuntu:26.04

ENV LANG=C.UTF-8

# Not updated by Dependabot, bumped by hand (see the README); the npm package of code-server needs Node 24, the standalone one brings its own
ARG CODE_SERVER_VERSION=4.151.0

# 1. System packages
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    git \
    libatomic1 \
    openssh-client \
    openssh-server \
    postgresql-client \
    procps \
    sudo \
    supervisor \
    vim \
    xz-utils \
    && rm -rf /var/lib/apt/lists/* /usr/share/doc/* /usr/share/man/*

# 2. Node.js in the version of .nvmrc
COPY .nvmrc /tmp/.nvmrc
RUN NODE_VERSION="$(cat /tmp/.nvmrc)" && curl -fsSL "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-x64.tar.xz" \
    | tar -xJ -C /usr/local --strip-components=1 --no-same-owner --exclude='*.md' --exclude='*/LICENSE'

# 3. GitHub CLI (gh) from its apt repository, the latest version at build time
RUN mkdir -p -m 755 /etc/apt/keyrings \
    && curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg -o /etc/apt/keyrings/githubcli-archive-keyring.gpg \
    && chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg \
    && echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" > /etc/apt/sources.list.d/github-cli.list \
    && apt-get update && apt-get install -y --no-install-recommends gh \
    && rm -rf /var/lib/apt/lists/* /usr/share/doc/* /usr/share/man/*

# 4. code-server (browser-based VS Code, standalone with its own Node)
RUN curl -fsSL https://code-server.dev/install.sh | sh -s -- --method=standalone --prefix=/usr/local --version="${CODE_SERVER_VERSION}"

# 5. Playwright browser OS dependencies.
RUN npx -y playwright install-deps chromium

# 6. pnpm in the version range of package.json
COPY package.json /tmp/package.json
RUN PNPM_VERSION="$(node -p "require('/tmp/package.json').devEngines.packageManager.version")" \
    && npm install -g "pnpm@${PNPM_VERSION}"

# 7. opencode, Claude Code (for the Claude subscription in opencode) and OpenSpec,
# in the versions of services/dev-machine/package-lock.json (Dependabot updates them)
COPY services/dev-machine/package.json services/dev-machine/package-lock.json /opt/dev-tools/
RUN cd /opt/dev-tools && npm ci
ENV PATH="/opt/dev-tools/node_modules/.bin:${PATH}"

# 8. Copy configuration files & entrypoint script
COPY services/dev-machine/supervisord.conf /etc/supervisor/supervisord.conf
COPY services/dev-machine/sshd_config /etc/ssh/sshd_config
COPY services/dev-machine/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh && mkdir -p /var/run/sshd

# 9. Run as non-root user "dev" (uid 1234) with passwordless sudo
RUN useradd -m -s /bin/bash -u 1234 dev && echo "dev ALL=(ALL) NOPASSWD:ALL" >> /etc/sudoers
USER dev
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
