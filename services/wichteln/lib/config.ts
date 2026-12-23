interface AppConfig {
  dbConnectionString: string
  sessionSecret: string
  appUrl: string
  oidcIssuer: string
  oidcClientId: string
  oidcClientSecret: string
}

/**
 * Reads the required runtime configuration from the environment. Every value
 * is mandatory: the app fails closed instead of starting with a default.
 */
export function getConfig(): AppConfig {
  return {
    appUrl: required('APP_URL').replace(/\/+$/, ''),
    dbConnectionString: required('DB_CONNECTION_STRING'),
    oidcClientId: required('OIDC_CLIENT_ID'),
    oidcClientSecret: required('OIDC_CLIENT_SECRET'),
    oidcIssuer: required('OIDC_ISSUER'),
    sessionSecret: required('SESSION_SECRET'),
  }
}

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing required environment variable: ${name}`)

  return value
}
