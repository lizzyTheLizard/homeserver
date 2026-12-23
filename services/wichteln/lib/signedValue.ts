import crypto from 'crypto'
import { getConfig } from './config'

/** Signs `value` with the session secret; the result is `payload.signature`. */
export function signPayload(value: unknown): string {
  const payload = Buffer.from(JSON.stringify(value)).toString('base64url')
  return `${payload}.${sign(payload)}`
}

/** Returns the signed value, or `null` when the signature is missing or wrong. */
export function verifyPayload(raw: string | undefined): unknown {
  if (!raw) return null
  const [payload, sig] = raw.split('.')
  if (!payload || !sig) return null
  const expected = sign(payload)
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null

  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
  } catch {
    return null
  }
}

function sign(value: string): string {
  return crypto.createHmac('sha256', getConfig().sessionSecret).update(value).digest('base64url')
}
