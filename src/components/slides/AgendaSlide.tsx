import React from 'react';
import { CalendarDays, Clock, MapPin } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';

/**
 * Slide de plantilla: agenda de actividades de HOY del perfil, tematizada.
 */
export default function AgendaSlide() {
  const { state } = useAppContext();
  const today = new Date().toISOString().split('T')[0];
  const events = state.agenda
    .filter((e) => e.date === today)
    .sort((a, b) => a.time.localeCompare(b.time))
    .slice(0, 6);

  return (
    <div className="flex h-full w-full flex-col bg-bg-base px-16 py-20 text-text-main">
      <div className="mb-12 flex items-center space-x-5">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-white">
          <CalendarDays className="h-10 w-10" />
        </div>
        <div>
          <h1 className="text-6xl font-bold" style={{ fontFamily: 'var(--heading-font)' }}>
            Hoy en el programa
          </h1>
          <p className="mt-2 text-2xl text-text-muted">
            {new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
      </div>

      {events.length === 0 ? (
        <div className="flex grow items-center justify-center text-3xl text-text-muted">
          Hoy no hay actividades programadas
        </div>
      ) : (
        <div className="flex grow flex-col justify-center space-y-6">
          {events.map((event) => (
            <div
              key={event.id}
              className="flex items-center space-x-8 bg-bg-surface p-8 shadow-md"
              style={{ borderRadius: 'var(--border-radius)' }}
            >
              <div className="flex w-40 shrink-0 items-center space-x-3 text-4xl font-bold text-primary">
                <Clock className="h-8 w-8 shrink-0" />
                <span>{event.time}</span>
              </div>
              <div className="min-w-0 grow">
                <h2 className="truncate text-4xl font-semibold">{event.title}</h2>
                <p className="mt-1 flex items-center space-x-2 text-2xl text-text-muted">
                  <MapPin className="h-6 w-6 shrink-0" />
                  <span className="truncate">
                    {event.location} · {event.type}
                  </span>
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
