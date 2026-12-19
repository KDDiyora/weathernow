import { act, renderHook, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useWeatherPreferences } from '@/hooks/use-weather-preferences';
import { searchOptions } from '@/lib/weather';

beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); document.documentElement.lang = 'en'; document.documentElement.classList.remove('dark'); });
describe('Language preferences', () => {
  it('saves Uzbek selection and restores it after reopening', () => {
    const first = renderHook(() => useWeatherPreferences());
    act(() => first.result.current.setPreferences(prev => ({ ...prev, language: 'uz' })));
    expect(JSON.parse(localStorage.getItem('weathernow-preferences') ?? '{}').language).toBe('uz');
    expect(document.documentElement.lang).toBe('uz');
    first.unmount();
    const reopened = renderHook(() => useWeatherPreferences());
    expect(reopened.result.current.preferences.language).toBe('uz');
  });
  it('saves Russian selection and restores it after reopening', () => {
    const first = renderHook(() => useWeatherPreferences());
    act(() => first.result.current.setPreferences(prev => ({ ...prev, language: 'ru' })));
    first.unmount();
    const reopened = renderHook(() => useWeatherPreferences());
    expect(reopened.result.current.preferences.language).toBe('ru');
    expect(document.documentElement.lang).toBe('ru');
  });
  it('allows returning to English', () => {
    localStorage.setItem('weathernow-preferences', JSON.stringify({ language: 'ru' }));
    const hook = renderHook(() => useWeatherPreferences());
    act(() => hook.result.current.setPreferences(prev => ({ ...prev, language: 'en' })));
    expect(JSON.parse(localStorage.getItem('weathernow-preferences') ?? '{}').language).toBe('en');
    expect(document.documentElement.lang).toBe('en');
  });
  it('keeps localized city search caches separate', () => {
    expect(searchOptions('Tashkent', 'uz').queryKey).not.toEqual(searchOptions('Tashkent', 'ru').queryKey);
    expect(searchOptions(' TASHKENT ', 'uz').queryKey).toEqual(searchOptions('tashkent', 'uz').queryKey);
  });
});