import { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { addRecent, defaultCity, direction, nextHourIndex, searchOptions, temperature, weatherOptions, type Weather } from '@/lib/weather';

afterEach(() => vi.unstubAllGlobals());
describe('WeatherNow rules', () => {
  it('starts in Tashkent, Uzbekistan', () => { expect(defaultCity.name).toBe('Tashkent'); expect(defaultCity.country).toBe('Uzbekistan'); expect(defaultCity.timezone).toBe('Asia/Tashkent'); expect(weatherOptions(defaultCity).queryKey).toEqual(['weather', 41.26465, 69.21627]); });
  it('converts all temperatures from Celsius to Fahrenheit', () => { expect(temperature(0, 'F')).toBe(32); expect(temperature(20, 'F')).toBe(68); expect(temperature(20, 'C')).toBe(20); });
  it('caches weather for ten minutes and searches for thirty minutes', () => { expect(weatherOptions(defaultCity).staleTime).toBe(600000); expect(searchOptions('Tashkent').staleTime).toBe(1800000); });
  it('normalizes search keys', () => { expect(searchOptions(' TASHKENT ').queryKey).toEqual(searchOptions('tashkent').queryKey); });
  it('reuses fresh weather and deduplicates simultaneous requests', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ timezone: 'Asia/Tashkent' }) });
    vi.stubGlobal('fetch', fetcher);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await Promise.all([client.fetchQuery(weatherOptions(defaultCity)), client.fetchQuery(weatherOptions(defaultCity))]);
    await client.fetchQuery(weatherOptions(defaultCity));
    expect(fetcher).toHaveBeenCalledTimes(1); client.clear();
  });
  it('keeps six unique recent cities, newest first', () => {
    const cities = Array.from({ length: 7 }, (_, i) => ({ ...defaultCity, id: i, latitude: i, name: `City ${i}` }));
    const recent = cities.reduce((list, city) => addRecent(list, city), [] as typeof cities);
    expect(recent).toHaveLength(6); expect(recent[0]?.name).toBe('City 6');
    expect(addRecent([defaultCity], defaultCity)).toHaveLength(1);
  });
  it('starts hourly forecasts at the current local hour', () => {
    const weather = { current: { time: '2026-12-16T12:45' }, hourly: { time: ['2026-12-16T11:00', '2026-12-16T12:00', '2026-12-16T13:00'] } } as Weather;
    expect(nextHourIndex(weather)).toBe(1);
  });
  it('maps wind bearings to directions', () => { expect(direction(0)).toBe('N'); expect(direction(90)).toBe('E'); expect(direction(270)).toBe('W'); expect(direction(360)).toBe('N'); });
});