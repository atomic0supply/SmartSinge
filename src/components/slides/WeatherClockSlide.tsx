import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Cloud, CloudRain, Sun } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { useWeather } from '../../services/weather';

/**
 * Slide de plantilla: hora, fecha y clima real (AEMET), tematizada.
 */
export default function WeatherClockSlide() {
  const { state } = useAppContext();
  const [now, setNow] = useState(new Date());
  const weather = useWeather(state.hotelLocation.municipioCode);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const WeatherIcon =
    weather.condition === 'sunny' ? Sun : weather.condition === 'rainy' ? CloudRain : Cloud;
  const weatherLabel =
    weather.condition === 'sunny' ? 'Soleado' : weather.condition === 'rainy' ? 'Lluvia' : 'Nublado';

  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-bg-base text-text-main">
      <p className="text-3xl uppercase tracking-[0.4em] text-text-muted">
        {state.hotelLocation.name}
      </p>
      <p className="mt-10 text-[11rem] font-light leading-none tracking-tight">
        {format(now, 'HH:mm')}
      </p>
      <p className="mt-6 text-4xl capitalize text-text-muted">
        {now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
      </p>
      <div
        className="mt-16 flex items-center space-x-6 bg-bg-surface px-14 py-8 shadow-md"
        style={{ borderRadius: 'var(--border-radius)' }}
      >
        <WeatherIcon className="h-16 w-16 text-accent" />
        <div className="text-left">
          <p className="text-4xl font-semibold">
            {weather.tempC !== undefined ? `${Math.round(weather.tempC)}°C` : weatherLabel}
          </p>
          {weather.tempC !== undefined && <p className="text-2xl text-text-muted">{weatherLabel}</p>}
        </div>
      </div>
    </div>
  );
}
