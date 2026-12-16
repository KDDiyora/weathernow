import { Cloud, CloudDrizzle, CloudLightning, CloudRain, CloudSnow, CloudSun, CloudMoon, Moon, Sun, Haze } from 'lucide-react';
export function WeatherIcon({ code, night = false, className = '' }: { code: number; night?: boolean; className?: string }) {
  const Icon = code === 0 ? (night ? Moon : Sun) : code <= 2 ? (night ? CloudMoon : CloudSun) : code === 3 ? Cloud : code <= 48 ? Haze : code <= 57 ? CloudDrizzle : code <= 67 ? CloudRain : code <= 77 ? CloudSnow : code <= 82 ? CloudRain : code <= 86 ? CloudSnow : CloudLightning;
  return <Icon aria-hidden="true" className={`weather-icon ${code <= 2 ? 'weather-fair' : ''} ${className}`} strokeWidth={1.65} />;
}