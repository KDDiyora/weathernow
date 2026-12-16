import { useEffect, useState } from 'react';
import { defaultCity, type City } from '@/lib/weather';

interface Preferences { unit: 'C' | 'F'; dark: boolean; favorites: City[]; recent: City[]; city: City }
const initial: Preferences = { unit: 'C', dark: false, favorites: [], recent: [], city: defaultCity };
function validCity(value: unknown): value is City {
  if (!value || typeof value !== 'object') return false;
  const city = value as Record<string, unknown>;
  return typeof city['name'] === 'string' && typeof city['country'] === 'string' && typeof city['id'] === 'number' && typeof city['latitude'] === 'number' && Math.abs(city['latitude']) <= 90 && typeof city['longitude'] === 'number' && Math.abs(city['longitude']) <= 180;
}
export function useWeatherPreferences() {
  const [preferences, setPreferences] = useState(initial);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState('');
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem('weathernow-preferences') ?? 'null');
      if (saved && typeof saved === 'object') {
        const p = saved as Record<string, unknown>;
        setPreferences({ unit: p['unit'] === 'F' ? 'F' : 'C', dark: p['dark'] === true, favorites: Array.isArray(p['favorites']) ? p['favorites'].filter(validCity) : [], recent: Array.isArray(p['recent']) ? p['recent'].filter(validCity).slice(0, 6) : [], city: validCity(p['city']) ? p['city'] : defaultCity });
      }
    } catch { setStorageError('Your browser could not restore saved preferences.'); }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    document.documentElement.classList.toggle('dark', preferences.dark);
    try { localStorage.setItem('weathernow-preferences', JSON.stringify(preferences)); }
    catch { setStorageError('Preferences cannot be saved in this browser.'); }
  }, [preferences, ready]);
  return { preferences, setPreferences, ready, storageError };
}