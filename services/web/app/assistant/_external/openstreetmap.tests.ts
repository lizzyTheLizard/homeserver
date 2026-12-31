import { beforeEach, describe, expect, test } from 'vitest'
import { getLocationByName, getLocationDescription } from './openstreetmap'

// These tests intentionally call the production Nominatim instance. Its usage policy allows 1 request per second, so
// Requests are spaced out, and a slow or briefly throttled answer is tolerated by a long timeout and retries.
const MIN_REQUEST_SPACING_MS = 1100
const TEST_TIMEOUT_MS = 30_000
const RETRIES = 2
let lastRequestAt = 0

describe('openstreetmap (live Nominatim)', { retry: RETRIES, timeout: TEST_TIMEOUT_MS }, () => {
  beforeEach(async () => {
    const wait = lastRequestAt + MIN_REQUEST_SPACING_MS - Date.now()
    if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait))
    lastRequestAt = Date.now()
  })

  test('should return a location description for Berlin', async () => {
    const result = await getLocationDescription({ lat: 52.52, lon: 13.405 })
    expect(result).toContain('Berlin')
  })

  test('should return coordinates for London within expected range', async () => {
    const result = await getLocationByName('London')
    expect(result.lat).toBeGreaterThan(51)
    expect(result.lat).toBeLessThan(52)
    expect(result.lon).toBeGreaterThan(-1)
    expect(result.lon).toBeLessThan(1)
  })

  test('should throw for a non-existent place name', async () => {
    // The empty result list must be the reason, a throttled or failed request must not make this test pass
    await expect(getLocationByName('xyznonexistentplace123456')).rejects.toThrow(/too_small|too small/i)
  })
})
