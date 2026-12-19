import { queryOptions } from '@tanstack/react-query';

export interface City { id: number; name: string; country: string; admin1?: string; latitude: number; longitude: number; timezone?: string }
export interface Weather {
  timezone: string; utc_offset_seconds: number;
  current: { time: string; temperature_2m: number; relative_humidity_2m: number; apparent_temperature: number; is_day: number; weather_code: number; surface_pressure: number; wind_speed_10m: number; wind_direction_10m: number };
  hourly: { time: string[]; temperature_2m: number[]; weather_code: number[]; precipitation_probability: number[]; visibility: number[]; uv_index: number[] };
  daily: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[]; sunrise: string[]; sunset: string[]; uv_index_max: number[]; precipitation_probability_max: number[] };
}
export const defaultCity: City = { id: 1512569, name: 'Tashkent', country: 'Uzbekistan', latitude: 41.26465, longitude: 69.21627, timezone: 'Asia/Tashkent' };
export const WEATHER_STALE = 10 * 60 * 1000;
export const SEARCH_STALE = 30 * 60 * 1000;
async function request<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal: signal ?? null });
  if (!response.ok) throw new Error('The weather service is temporarily unavailable. Please try again.');
  return response.json() as Promise<T>;
}
export function weatherOptions(city: City) {
  const params = new URLSearchParams({ latitude: String(city.latitude), longitude: String(city.longitude), timezone: 'auto', forecast_days: '7', current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m', hourly: 'temperature_2m,weather_code,precipitation_probability,visibility,uv_index', daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max' });
  return queryOptions({ queryKey: ['weather', city.latitude, city.longitude], queryFn: ({ signal }) => request<Weather>(`https://api.open-meteo.com/v1/forecast?${params}`, signal), staleTime: WEATHER_STALE, gcTime: 60 * 60 * 1000, refetchInterval: WEATHER_STALE, retry: 1 });
}
export function searchOptions(text: string, language: 'en' | 'uz' | 'ru' = 'en') {
  const normalized = text.trim().toLowerCase();
  return queryOptions({ queryKey: ['cities', normalized, language], queryFn: async ({ signal }) => (await request<{ results?: City[] }>(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(normalized)}&count=8&language=${language}&format=json`, signal)).results ?? [], staleTime: SEARCH_STALE, gcTime: SEARCH_STALE, enabled: normalized.length >= 2, retry: 1 });
}
export function temperature(value: number, unit: 'C' | 'F') { return Math.round(unit === 'F' ? value * 9 / 5 + 32 : value); }
export function condition(code: number) {
  if (code === 0) return 'Clear sky';
  if (code <= 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code <= 48) return 'Foggy';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rainy';
  if (code <= 77) return 'Snowy';
  if (code <= 82) return 'Rain showers';
  if (code <= 86) return 'Snow showers';
  return 'Thunderstorm';
}
export function direction(degrees: number) { return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(degrees / 45) % 8] ?? 'N'; }
export function nextHourIndex(weather: Weather) { const index = weather.hourly.time.findIndex(time => time >= weather.current.time.slice(0, 13) + ':00'); return Math.max(0, index); }
export function addRecent(cities: City[], city: City) { return [city, ...cities.filter(item => item.latitude !== city.latitude || item.longitude !== city.longitude)].slice(0, 6); }