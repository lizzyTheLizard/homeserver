import { describe, expect, test } from 'vitest'
import { openmeteoRequest, parseOpenMeteoData } from './openmeteo'
import { Temporal } from '@js-temporal/polyfill'

describe('parseOpenMeteoData', () => {
  test('parses daily data', () => {
    const daily = {
      sunrise: ['07:30', '07:31'],
      sunset: ['16:45', '16:46'],
      temperature_2m_max: [10, 12],
      temperature_2m_min: [2, 4],
      time: ['2025-01-01', '2025-01-02'],
      weather_code: [0, 61],
    }
    const result = parseOpenMeteoData(daily)
    expect(result['2025-01-01']).toEqual({
      sunrise: '07:30',
      sunset: '16:45',
      temperature_2m_max: 10,
      temperature_2m_min: 2,
      weather_condition: 'Clear sky',
    })
    expect(result['2025-01-02']).toEqual({
      sunrise: '07:31',
      sunset: '16:46',
      temperature_2m_max: 12,
      temperature_2m_min: 4,
      weather_condition: 'Light rain',
    })
  })

  test('parses hourly data with temperature mapping', () => {
    const hourly = {
      precipitation: [0.2],
      temperature_2m: [5],
      time: ['2025-01-01T00:00'],
      weather_code: [3],
    }
    const result = parseOpenMeteoData(hourly)
    expect(result['2025-01-01T00:00']).toEqual({
      precipitation: 0.2,
      temperature: 5,
      weather_condition: 'Overcast',
    })
  })

  test('throws for invalid input', () => {
    expect(() => parseOpenMeteoData(null)).toThrow('Invalid Open-Meteo data format')
    expect(() => parseOpenMeteoData('string')).toThrow('Invalid Open-Meteo data format')
    expect(() => parseOpenMeteoData({})).toThrow('Invalid Open-Meteo data format: missing time array')
  })
})

describe('openmeteoRequest', () => {
  test('should return a valid 5-day daily forecast via openmeteoRequest and parseOpenMeteoData', async () => {
    const today = Temporal.Now.plainDateISO()
    const tomorrow = today.add({ days: 1 })
    const endDate = today.add({ days: 4 }).toString()
    const params = {
      daily:
        'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant',
      end_date: endDate,
      start_date: today.toString(),
    }
    const data = await openmeteoRequest(52.52, 13.404, params)
    const parsedResult = parseOpenMeteoData(data.daily)

    expect(typeof parsedResult).toBe('object')
    expect(parsedResult[today.toString()]).toEqual({
      precipitation_probability_max: expect.any(Number) as number,
      precipitation_sum: expect.any(Number) as number,
      sunrise: expect.any(String) as string,
      sunset: expect.any(String) as string,
      temperature_2m_max: expect.any(Number) as number,
      temperature_2m_min: expect.any(Number) as number,
      weather_condition: expect.any(String) as string,
      wind_direction_10m_dominant: expect.any(Number) as number,
      wind_speed_10m_max: expect.any(Number) as number,
    })
    expect(parsedResult[tomorrow.toString()]).toEqual({
      precipitation_probability_max: expect.any(Number) as number,
      precipitation_sum: expect.any(Number) as number,
      sunrise: expect.any(String) as string,
      sunset: expect.any(String) as string,
      temperature_2m_max: expect.any(Number) as number,
      temperature_2m_min: expect.any(Number) as number,
      weather_condition: expect.any(String) as string,
      wind_direction_10m_dominant: expect.any(Number) as number,
      wind_speed_10m_max: expect.any(Number) as number,
    })
    expect(Object.keys(parsedResult).length).toBe(5)
  })
})
