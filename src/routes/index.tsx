import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { z } from 'zod';
import { ArrowDown, ArrowUp, ArrowUpRight, Check, ChevronLeft, ChevronRight, Clock3, CloudSun, Compass, Droplets, Gauge, Heart, LayoutDashboard, LocateFixed, MapPin, Moon, RefreshCw, Search, ShieldCheck, Sparkles, Sun, Sunrise, Sunset, Trash2, Wind, X, Eye } from 'lucide-react';
import { addRecent, condition, direction, nextHourIndex, searchOptions, temperature, weatherOptions, type City, type Weather } from '@/lib/weather';
import { useWeatherPreferences } from '@/hooks/use-weather-preferences';
import { WeatherIcon } from '@/components/weather-icon';
import { Button } from '@/components/ui/button';
import { Globe2 } from 'lucide-react';
import { LanguageContext, locales, translate, useTranslation } from '@/lib/i18n';

export const Route = createFileRoute('/')({
  validateSearch: z.object({ view: z.string().optional(), q: z.string().optional() }),
  head: () => ({ meta: [{ title: 'WeatherNow — A little clarity for your day' }, { name: 'description', content: 'Your calm, everyday weather companion. Explore live weather, hourly forecasts, and a seven-day outlook for cities worldwide.' }, { property: 'og:title', content: 'WeatherNow — Your everyday weather companion' }, { property: 'og:description', content: 'Live weather, worldwide city search, and beautiful forecasts powered by Open-Meteo.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: Index,
});

function Index() {
  const { preferences: p, setPreferences, ready, storageError } = useWeatherPreferences();
  const locale = locales[p.language];
  const t = (text: string, values?: Record<string, string | number>) => translate(p.language, text, values);
  const { view, q = '' } = Route.useSearch();
  const navigate = Route.useNavigate();
  const section = view === 'favorites' || view === 'recent' ? view : 'dashboard';
  const [debounced, setDebounced] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [now, setNow] = useState<Date | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const timer = setTimeout(() => setDebounced(q), 400); return () => clearTimeout(timer); }, [q]);
  useEffect(() => { setNow(new Date()); const timer = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(timer); }, []);
  const weather = useQuery({ ...weatherOptions(p.city), enabled: ready });
  const search = useQuery(searchOptions(debounced, p.language));
  const data = weather.data;
  const favorite = p.favorites.some(city => city.id === p.city.id);
  function selectCity(city: City) {
    setPreferences(prev => ({ ...prev, city, recent: addRecent(prev.recent, city) }));
    setSearchOpen(false); setNotice('');
    void navigate({ search: { }, replace: true });
  }
  function toggleFavorite() {
    setPreferences(prev => ({ ...prev, favorites: favorite ? prev.favorites.filter(city => city.id !== p.city.id) : [...prev.favorites, p.city] }));
  }
  function useLocation() {
    if (!navigator.geolocation) { setNotice("Location is not supported by your browser. Search for a city instead."); return; }
    setLocationLoading(true); setNotice('');
    navigator.geolocation.getCurrentPosition(position => {
      selectCity({ id: -1, name: "Current location", country: "Your local weather", latitude: position.coords.latitude, longitude: position.coords.longitude });
      setLocationLoading(false);
    }, error => { setLocationLoading(false); setNotice(error.code === 1 ? "Location permission was denied. Allow location access in your browser, or search for a city." : "We couldn’t find your location. Please try again or search for a city."); }, { timeout: 10000, maximumAge: 300000 });
  }
  const localDate = now && data ? new Intl.DateTimeFormat(locale, { timeZone: data.timezone, weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(now) : t("Your weather, wherever you are");
  const localTime = now && data ? new Intl.DateTimeFormat(locale, { timeZone: data.timezone, hour: 'numeric', minute: '2-digit' }).format(now) : '—';
  return (
    <LanguageContext.Provider value={p.language}><div className="app-shell">
      <aside className="sidebar">
        <Link to="/" search={{}} className="brand" aria-label="WeatherNow home"><span className="brand-mark"><CloudSun size={26} /></span><span>Weather<span className="text-primary">Now</span><small>{t("A little clarity, every day.")}</small></span></Link>
        <p className="sidebar-label">{t("YOUR WEATHER")}</p>
        <nav aria-label={t("Main navigation")}>
          <Link to="/" search={{}} className={`nav-item ${section === 'dashboard' ? 'active' : ''}`}><LayoutDashboard size={18} /> {t("Dashboard")}<span className="nav-dot" /></Link>
          <Link to="/" search={{ view: 'favorites' }} className={`nav-item ${section === 'favorites' ? 'active' : ''}`}><Heart size={18} /> {t("Favorite cities")}<span className="nav-count">{p.favorites.length}</span></Link>
          <Link to="/" search={{ view: 'recent' }} className={`nav-item ${section === 'recent' ? 'active' : ''}`}><Clock3 size={18} /> {t("Recent searches")}</Link>
        </nav>
        <div className="sidebar-divider" />
        <div className="sidebar-title"><p className="sidebar-label">{t("PINNED CITIES")}</p><Heart size={14} /></div>
        {p.favorites.length === 0 ? <div className="sidebar-empty"><MapPin size={20} /><p>{t("Your favorite places,")}<br />{t("one tap away.")}</p><span>{t("Tap the heart to save a city.")}</span></div> : p.favorites.map(city => <button key={city.id} className="pinned-city" onClick={() => selectCity(city)}><MapPin size={16} /><span>{t(city.name)}<small>{t(city.country)}</small></span><ChevronRight size={14} /></button>)}
        <div className="sidebar-bottom"><div className="little-note"><Sparkles size={20} /><strong>{t("A world of weather.")}</strong><p>{t("Find a little clarity for wherever life takes you.")}</p><span>{t("Made for your everyday")}<ArrowUpRight size={14} /></span></div><div className="powered"><span className="status-dot" /> {t("Powered by Open-Meteo")}<small>{t("Free. Open. Always up to date.")}</small></div></div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">{t("Your workspace")}<ChevronRight size={13} /><span>{section === 'dashboard' ? t("Weather dashboard") : section === 'favorites' ? t("Favorite cities") : t("Recent searches")}</span></div>
          <div className="top-controls"><div className="language-selector"><Globe2 size={15} /><label className="sr-only" htmlFor="weather-language">{t('Language')}</label><select id="weather-language" value={p.language} onChange={event => { const language = event.target.value; if (language === 'en' || language === 'uz' || language === 'ru') setPreferences(prev => ({ ...prev, language })); }}><option value="en">English</option><option value="uz">O‘zbekcha</option><option value="ru">Русский</option></select></div><div className="unit-toggle" aria-label={t("Temperature unit")}>{(['C', 'F'] as const).map(unit => <button key={unit} aria-pressed={p.unit === unit} className={p.unit === unit ? 'selected' : ''} onClick={() => setPreferences(prev => ({ ...prev, unit }))}>°{unit}</button>)}</div><span className="control-divider" /><button className="icon-button" aria-label={p.dark ? t("Switch to light mode") : t("Switch to dark mode")} onClick={() => setPreferences(prev => ({ ...prev, dark: !prev.dark }))}>{p.dark ? <Sun size={20} /> : <Moon size={20} />}</button><div className="avatar" aria-label={t("Weather companion")}><CloudSun size={20} /></div></div>
        </header>
        <div className="page-content">
          <div className="page-heading"><div><div className="eyebrow"><span className="status-dot" /> {t("YOUR EVERYDAY WEATHER COMPANION")}</div><h1>{section === 'dashboard' ? t("A little clarity for your day.") : section === 'favorites' ? t("Your favorite places.") : t("Places you’ve explored.")}</h1><p>{section === 'dashboard' ? t("Plan your day with a fresh perspective on the forecast.") : section === 'favorites' ? t("Keep the places that matter to you close.") : t("Pick up where your last search took you.")}</p></div><div className="heading-date"><span>{localDate}</span><small><Clock3 size={13} /> {localTime} {t("local time")}</small></div></div>
          <div className="search-row">
            <div className="search-container"><Search size={20} /><input aria-label={t("Search for a city")} placeholder={t("Search for a city…")} value={q} autoComplete="off" onFocus={() => setSearchOpen(true)} onChange={event => { setSearchOpen(true); void navigate({ search: prev => ({ ...prev, q: event.target.value || undefined }), replace: true }); }} onKeyDown={event => { if (event.key === 'Escape') setSearchOpen(false); if (event.key === 'Enter' && search.data?.[0]) selectCity(search.data[0]); }} /><span className="search-hint">{t("Explore anywhere")}</span>{q && <button className="icon-button" aria-label={t("Clear city search")} onClick={() => { void navigate({ search: prev => ({ ...prev, q: undefined }), replace: true }); setSearchOpen(false); }}><X size={16} /></button>}
              {searchOpen && q.trim().length >= 2 && <div className="search-results" role="region" aria-label={t("City search results")}>{(q !== debounced || search.isFetching) && <p role="status">{t("Finding your city…")}</p>}{search.isError && <p role="alert">{t("City search is unavailable. Check your connection and try again.")}</p>}{q === debounced && !search.isFetching && !search.isError && search.data?.length === 0 && <p>{t("No cities found. Try another spelling.")}</p>}{q === debounced && search.data?.map(city => <button key={city.id} onClick={() => selectCity(city)}><MapPin size={17} /><span><strong>{t(city.name)}</strong><small>{[city.admin1, city.country].filter(Boolean).join(', ')}</small></span><ArrowUpRight size={15} /></button>)}<button className="close-search" onClick={() => setSearchOpen(false)}>{t("Close search")}</button></div>}
            </div>
            <Button variant="outline" className="location-button" disabled={!ready || locationLoading} onClick={useLocation}><LocateFixed size={17} />{locationLoading ? t("Locating…") : t("Use my location")}</Button>
          </div>
          {(notice || storageError) && <div role="alert" className="notice">{t(notice || storageError)}<button className="icon-button" aria-label={t("Dismiss message")} onClick={() => setNotice('')}><X size={16} /></button></div>}
          {section !== 'dashboard' ? <><div className="section-heading"><h2>{section === 'favorites' ? t("Saved for a quick look") : t("Your recent searches")} <span className="section-count">{section === 'favorites' ? p.favorites.length : p.recent.length}</span></h2>{section === 'recent' && p.recent.length > 0 && <button className="text-button" onClick={() => setPreferences(prev => ({ ...prev, recent: [] }))}><Trash2 size={15} />{t("Clear history")}</button>}</div><div className="saved-grid">{(section === 'favorites' ? p.favorites : p.recent).map(city => <SavedCity key={city.id} city={city} unit={p.unit} select={() => selectCity(city)} remove={section === 'favorites' ? () => setPreferences(prev => ({ ...prev, favorites: prev.favorites.filter(item => item.id !== city.id) })) : undefined} />)}</div>{(section === 'favorites' ? p.favorites : p.recent).length === 0 && <div className="empty-state">{section === 'favorites' ? <Heart size={38} /> : <Clock3 size={38} />}<h2>{section === 'favorites' ? t("A place for your favorite places") : t("Your next adventure starts with a search")}</h2><p>{section === 'favorites' ? t("Search for a city and tap the heart to save it here.") : t("Cities you search for will appear here for easy access.")}</p><Link to="/" search={{}} className="back-link">{t("Explore the dashboard")}<ArrowUpRight size={16} /></Link></div>}</> : <>
            <div className="section-heading current-heading"><h2><MapPin size={17} />{t(p.city.name)}, <span>{t(p.city.country)}</span></h2><div className="live-label"><span className="status-dot" />{weather.isFetching ? t("Updating weather") : t("Live weather")}<button className="icon-button" disabled={weather.isFetching || !ready} aria-label={t("Refresh weather")} onClick={() => void weather.refetch()}><RefreshCw size={14} className={weather.isFetching ? 'animate-spin' : ''} /></button></div></div>
            {weather.isError && <div className="error-state" role="alert"><CloudSun size={38} /><h2>{t("Forecast temporarily unavailable")}</h2><p>{t("We couldn’t load the weather. Check your internet connection and try again.")}</p><Button onClick={() => void weather.refetch()}>{t("Try again")}</Button></div>}
            {!data && !weather.isError && <div className="weather-skeleton" role="status" aria-label={t("Loading weather")}><div /><div /><div /><p>{t('Getting a fresh forecast for {city}…', { city: t(p.city.name) })}</p></div>}
            {data && <>
              <section className="current-card" aria-label={t("Current weather")}><div className="current-left"><div className="current-top"><span className="current-pill"><span className="status-dot" /> {t("CURRENT WEATHER")}</span><button className={`favorite-button ${favorite ? 'is-favorite' : ''}`} aria-label={favorite ? t("Remove city from favorites") : t("Add city to favorites")} aria-pressed={favorite} onClick={toggleFavorite}><Heart size={18} fill={favorite ? 'currentColor' : 'none'} /></button></div><div className="temperature-line"><strong>{temperature(data.current.temperature_2m, p.unit)}<span>°</span></strong><div><h2>{t(condition(data.current.weather_code))}</h2><p>{t("Feels like")} {temperature(data.current.apparent_temperature, p.unit)}°{p.unit}</p></div></div><div className="high-low"><span><ArrowUp size={14} />{t("High")} {temperature(data.daily.temperature_2m_max[0] ?? 0, p.unit)}°</span><span><ArrowDown size={14} />{t("Low")} {temperature(data.daily.temperature_2m_min[0] ?? 0, p.unit)}°</span><span className="current-time">{localTime}</span></div><div className="current-bottom"><span><Wind size={16} />{data.current.wind_speed_10m} km/h {direction(data.current.wind_direction_10m)}</span><span><Droplets size={16} />{data.current.relative_humidity_2m}% {t('humidity')}</span></div></div><div className="weather-art" aria-hidden="true"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className={`art-sun ${data.current.is_day ? '' : 'art-moon'}`} /><div className="art-cloud cloud-back" /><div className="art-cloud cloud-front" /><div className="art-spark spark-one" /><div className="art-spark spark-two" /><div className="art-caption"><MapPin size={13} />{t(p.city.name)}<span>{data.timezone.replaceAll('_', ' ')}</span></div></div></section>
              <div className="forecast-grid"><section className="panel hourly-panel"><div className="panel-heading"><div><h2><Clock3 size={18} />{t("Hourly forecast")}</h2><p>{t("A closer look at the next 24 hours")}</p></div><div className="forecast-arrows"><button className="icon-button" aria-label={t("Previous forecast hours")} onClick={() => scrollRef.current?.scrollBy({ left: -340, behavior: 'smooth' })}><ChevronLeft size={16} /></button><button className="icon-button" aria-label={t("Next forecast hours")} onClick={() => scrollRef.current?.scrollBy({ left: 340, behavior: 'smooth' })}><ChevronRight size={16} /></button></div></div><div className="hourly-scroll" ref={scrollRef}>{data.hourly.time.slice(nextHourIndex(data), nextHourIndex(data) + 24).map((time, offset) => { const i = nextHourIndex(data) + offset; const hour = Number(time.slice(11, 13)); return <div className={`hour-item ${offset === 0 ? 'hour-current' : ''}`} key={time}><span>{offset === 0 ? t("Now") : new Intl.DateTimeFormat(locale, { hour: 'numeric', timeZone: 'UTC' }).format(new Date(time + 'Z'))}</span><WeatherIcon code={data.hourly.weather_code[i] ?? 0} night={hour < 6 || hour >= 19} /><strong>{temperature(data.hourly.temperature_2m[i] ?? 0, p.unit)}°</strong><small><Droplets size={11} />{data.hourly.precipitation_probability[i]}%</small></div>; })}</div><div className="hourly-footer"><span><Droplets size={13} />{t("Precipitation probability")}</span><span>{t("Times shown locally")}</span></div></section>
              <section className="panel daily-panel"><div className="panel-heading"><div><h2><CalendarIcon />{t("7-day forecast")}</h2><p>{t("A little foresight for the week ahead")}</p></div><span className="tiny-badge">{t("THIS WEEK")}</span></div><div className="daily-list">{data.daily.time.map((date, i) => <div className="daily-row" key={date}><div className="day-name"><strong>{i === 0 ? t("Today") : new Date(date + 'T12:00:00').toLocaleDateString(locale, { weekday: 'short' })}</strong><span>{new Date(date + 'T12:00:00').toLocaleDateString(locale, { month: 'short', day: 'numeric' })}</span></div><WeatherIcon code={data.daily.weather_code[i] ?? 0} /><span className="daily-condition">{t(condition(data.daily.weather_code[i] ?? 0))}</span><span className="rain-chance"><Droplets size={11} />{data.daily.precipitation_probability_max[i]}%</span><strong>{temperature(data.daily.temperature_2m_max[i] ?? 0, p.unit)}°</strong><span className="daily-low">{temperature(data.daily.temperature_2m_min[i] ?? 0, p.unit)}°</span></div>)}</div></section></div>
              <div className="section-heading details-heading"><h2>{t("Today’s highlights")}</h2><span>{t("The details that make a difference")}</span></div><WeatherDetails data={data} />
              <div className="bottom-note"><ShieldCheck size={16} /><span>{t("Good plans start with good information.")}</span><small>{t("Forecasts refreshed every 10 minutes.")}</small><Check size={14} /></div>
            </>}
          </>}
          <footer className="footer"><span>WeatherNow <span>— {t('A little clarity, every day.')}</span></span><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">{t("Weather data by Open-Meteo")}<ArrowUpRight size={12} /></a></footer>
        </div>
      </main>
    </div></LanguageContext.Provider>
  );
}

function CalendarIcon() { return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2" /></svg>; }
function SavedCity({ city, unit, select, remove }: { city: City; unit: 'C' | 'F'; select: () => void; remove: (() => void) | undefined }) {
  const { t } = useTranslation();
  const query = useQuery(weatherOptions(city));
  return <article className="panel saved-card"><div className="saved-card-top"><MapPin size={18} />{remove && <button className="icon-button" aria-label={t('Remove {city} from favorites', { city: t(city.name) })} onClick={remove}><X size={16} /></button>}</div><button onClick={select} className="saved-city-button"><h2>{t(city.name)}</h2><p>{t(city.country)}</p>{query.data ? <div className="saved-weather"><strong>{temperature(query.data.current.temperature_2m, unit)}°</strong><WeatherIcon code={query.data.current.weather_code} /><span>{t(condition(query.data.current.weather_code))}</span></div> : <p>{query.isError ? t("Weather unavailable — open to retry") : t("Loading forecast…")}</p>}<span className="view-forecast">{t("View forecast")}<ArrowUpRight size={16} /></span></button></article>;
}
function DetailCard({ icon, name, value, unit, children }: { icon: ReactNode; name: string; value: ReactNode; unit?: string; children: ReactNode }) { return <article className="panel detail-card"><h3>{icon}{name}</h3><div className="detail-value">{value}<span>{unit}</span></div>{children}</article>; }
function WeatherDetails({ data }: { data: Weather }) {
  const { t, locale } = useTranslation();
  const i = nextHourIndex(data); const uv = data.hourly.uv_index[i] ?? 0; const visibility = (data.hourly.visibility[i] ?? 0) / 1000;
  const time = (value: string | undefined) => { if (!value) return '—'; return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(new Date(value + 'Z')); };
  return <div className="details-grid"><DetailCard icon={<Droplets size={17} />} name={t("Humidity")} value={data.current.relative_humidity_2m} unit="%"><div className="meter"><span style={{ width: `${data.current.relative_humidity_2m}%` }} /></div><p>{data.current.relative_humidity_2m > 70 ? t("High humidity") : data.current.relative_humidity_2m < 30 ? t("Dry air") : t("Comfortable humidity")}</p></DetailCard><DetailCard icon={<Wind size={17} />} name={t("Wind")} value={data.current.wind_speed_10m} unit="km/h"><div className="detail-description"><Compass size={27} /><p>{t("From the")} {direction(data.current.wind_direction_10m)}<small>{data.current.wind_direction_10m}° {t('wind direction')}</small></p></div></DetailCard><DetailCard icon={<Sun size={17} />} name={t("UV index")} value={uv.toFixed(1)}><span className="uv-badge">{uv < 3 ? t("Low") : uv < 6 ? t("Moderate") : uv < 8 ? t("High") : t("Very high")}</span><div className="uv-meter"><span style={{ left: `${Math.min(uv / 11 * 100, 97)}%` }} /></div><p>{uv < 3 ? t("Low sun exposure") : t("Sun protection recommended")}</p></DetailCard><DetailCard icon={<Gauge size={17} />} name={t("Pressure")} value={Math.round(data.current.surface_pressure)} unit="hPa"><div className="pressure-graphic"><span /><span /><span /><span /><span /><span /><span /><span /><span /></div><p>{t("Surface atmospheric pressure")}</p></DetailCard><DetailCard icon={<Eye size={17} />} name={t("Visibility")} value={Math.round(visibility)} unit="km"><div className="detail-description"><Eye size={27} /><p>{visibility >= 10 ? t("A clear view ahead") : visibility >= 4 ? t("Moderate visibility") : t("Reduced visibility")}<small>{t("Current viewing distance")}</small></p></div></DetailCard><article className="panel detail-card sun-card"><h3><Sunrise size={17} />{t("Sunrise & sunset")}</h3><div className="sun-arc"><span /><Sun size={20} /></div><div className="sun-times"><div><Sunrise size={15} /><strong>{time(data.daily.sunrise[0])}</strong><small>{t("Sunrise")}</small></div><div><Sunset size={15} /><strong>{time(data.daily.sunset[0])}</strong><small>{t("Sunset")}</small></div></div></article></div>;
}
