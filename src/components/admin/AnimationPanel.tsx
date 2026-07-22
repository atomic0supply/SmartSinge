import React, { useState } from 'react';
import { useAppContext, type ActivityEvent } from '../../context/AppContext';
import { translateTexts } from '../../services/translate';
import { GripVertical, Trash2, Plus, BellRing, Sparkles, Loader2, Calendar as CalendarIcon, List, Repeat, ChevronLeft, ChevronRight, X } from 'lucide-react';

export default function AnimationPanel() {
  const { state, updateAgenda, setActiveBanner } = useAppContext();
  const { agenda, activeBanner } = state;
  const [bannerInput, setBannerInput] = useState(activeBanner?.es || '');
  const [isTranslating, setIsTranslating] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('calendar');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  
  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [eventForm, setEventForm] = useState({
    title: '',
    time: '12:00',
    date: new Date().toISOString().split('T')[0],
    type: 'General',
    location: '',
    recurrence: 'none', // none, weekly, biweekly
    recurrenceCount: 4
  });

  const handlePublishWithAITranslation = async () => {
    const text = bannerInput.trim();
    if (!text) return;
    setIsTranslating(true);
    try {
      const [t] = await translateTexts([text], 'banner');
      setActiveBanner({ es: text, en: t.en, de: t.de });
    } catch (err) {
      console.error('[banner] fallo al traducir con IA:', err);
      // Sin traducción disponible: se publica el original en los tres idiomas.
      setActiveBanner({ es: text, en: text, de: text });
      window.alert('No se pudo traducir con IA; el aviso se publica en español en todos los idiomas.');
    } finally {
      setIsTranslating(false);
    }
  };

  const handleClearBanner = () => {
    setBannerInput('');
    setActiveBanner(null);
  };

  const updateEvent = (id: string, field: keyof ActivityEvent, value: string) => {
     updateAgenda(agenda.map(e => e.id === id ? { ...e, [field]: value } : e));
  };

  const removeEvent = (id: string) => {
    updateAgenda(agenda.filter(e => e.id !== id));
  };

  const handleSaveEvent = () => {
    if (!eventForm.title || !eventForm.date || !eventForm.location) return;

    let newEvents: ActivityEvent[] = [];
    const baseDate = new Date(eventForm.date);

    let count = 1;
    if (eventForm.recurrence !== 'none') {
       count = eventForm.recurrenceCount;
    }

    for (let i = 0; i < count; i++) {
       const currentDate = new Date(baseDate);
       if (eventForm.recurrence === 'weekly') {
         currentDate.setDate(currentDate.getDate() + (i * 7));
       } else if (eventForm.recurrence === 'biweekly') {
         currentDate.setDate(currentDate.getDate() + (i * 14));
       }
       
       newEvents.push({
         id: Math.random().toString(),
         title: eventForm.title,
         time: eventForm.time,
         date: currentDate.toISOString().split('T')[0],
         type: eventForm.type,
         location: eventForm.location
       });
    }

    updateAgenda([...agenda, ...newEvents]);
    setShowModal(false);
    setEventForm({ ...eventForm, title: '', location: '', recurrence: 'none' });
  };

  // Calendar Helpers
  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay();
  // Adjust so Monday is 0
  const startOffset = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
  const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

  const groupedAgenda = agenda.reduce((acc, event) => {
    if (!acc[event.date]) acc[event.date] = [];
    acc[event.date].push(event);
    return acc;
  }, {} as Record<string, ActivityEvent[]>);

  const sortedDates = Object.keys(groupedAgenda).sort();

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12 relative">
      <div>
        <h2 className="text-3xl font-bold mb-2">Panel de Animación</h2>
        <p className="text-gray-600">Gestiona la agenda, vista de calendario y avisos emergentes.</p>
      </div>

      {/* Avisos de Última Hora */}
      <div className="bg-red-50 p-6 rounded-xl border border-red-100 shadow-sm space-y-4 relative overflow-hidden">
        <h3 className="text-xl font-semibold text-red-900 flex items-center">
           <BellRing className="w-6 h-6 mr-2" />
           Alertas "Última Hora" (Multi-idioma IA)
        </h3>
        <p className="text-sm text-red-700">Muestra un mensaje urgente en el tótem. La IA de Gemini lo traducirá automáticamente a los idiomas principales del hotel.</p>
        <div className="flex space-x-4">
           <input 
             type="text" 
             value={bannerInput}
             onChange={(e) => setBannerInput(e.target.value)}
             placeholder="Ej. Clase de Aquagym trasladada a piscina cubierta por lluvia."
             className="flex-1 border border-red-200 rounded-md px-4 py-2 bg-white focus:ring-2 focus:ring-red-400"
             disabled={isTranslating}
           />
           <button 
             onClick={handlePublishWithAITranslation}
             disabled={isTranslating || !bannerInput.trim()}
             className="px-6 py-2 bg-red-600 text-white rounded-md font-medium hover:bg-red-700 transition-colors flex items-center space-x-2 disabled:opacity-50"
           >
             {isTranslating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Traduciendo...</span>
                </>
             ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Traducir y Publicar</span>
                </>
             )}
           </button>
           <button 
             onClick={handleClearBanner}
             className="px-6 py-2 bg-white text-red-600 border border-red-200 rounded-md font-medium hover:bg-red-50 transition-colors"
           >
             Retirar
           </button>
        </div>
        {activeBanner && !isTranslating && (
          <div className="mt-4 p-4 bg-white border border-red-100 rounded-lg text-sm text-gray-700 space-y-1">
             <p><span className="font-bold text-gray-900">ES:</span> {activeBanner.es}</p>
             <p><span className="font-bold text-gray-900">EN:</span> {activeBanner.en}</p>
             <p><span className="font-bold text-gray-900">DE:</span> {activeBanner.de}</p>
          </div>
        )}
      </div>

      {/* Agenda Header & Toggle */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col space-y-6">
        <div className="flex justify-between items-center border-b border-gray-100 pb-4">
           <div className="flex items-center space-x-6">
             <div>
               <h3 className="text-xl font-semibold">Programación de Actividades</h3>
               <p className="text-sm text-gray-500">Agrupa y repite eventos en el tiempo.</p>
             </div>
             <div className="flex bg-gray-100 p-1 rounded-lg">
                <button 
                  onClick={() => setViewMode('calendar')}
                  className={`flex items-center space-x-2 px-3 py-1.5 rounded-md text-sm transition-colors ${viewMode === 'calendar' ? 'bg-white shadow text-gray-900 font-medium' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <CalendarIcon className="w-4 h-4" />
                  <span>Calendario</span>
                </button>
                <button 
                  onClick={() => setViewMode('list')}
                  className={`flex items-center space-x-2 px-3 py-1.5 rounded-md text-sm transition-colors ${viewMode === 'list' ? 'bg-white shadow text-gray-900 font-medium' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <List className="w-4 h-4" />
                  <span>Lista Lineal</span>
                </button>
             </div>
           </div>
           
           <button onClick={() => setShowModal(true)} className="flex items-center space-x-2 text-sm bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800">
             <Plus className="w-4 h-4" />
             <span>Añadir Actividad</span>
           </button>
        </div>

        {/* View: Calendar */}
        {viewMode === 'calendar' && (
          <div className="space-y-4">
             <div className="flex items-center justify-between">
                <h4 className="text-xl font-bold bg-gray-50 px-4 py-2 rounded-lg border border-gray-200">
                  {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                </h4>
                <div className="flex space-x-2">
                   <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))} className="p-2 border border-gray-200 rounded-md hover:bg-gray-50">
                     <ChevronLeft className="w-5 h-5 text-gray-600" />
                   </button>
                   <button onClick={() => setCurrentMonth(new Date())} className="px-4 py-2 border border-gray-200 rounded-md text-sm font-medium hover:bg-gray-50">
                     Hoy
                   </button>
                   <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))} className="p-2 border border-gray-200 rounded-md hover:bg-gray-50">
                     <ChevronRight className="w-5 h-5 text-gray-600" />
                   </button>
                </div>
             </div>

             <div className="grid grid-cols-7 gap-px bg-gray-200 rounded-lg overflow-hidden border border-gray-200">
                {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(d => (
                  <div key={d} className="bg-gray-50 p-2 text-center text-xs font-semibold uppercase text-gray-500">
                    {d}
                  </div>
                ))}
                
                {Array.from({ length: startOffset }).map((_, i) => (
                  <div key={`empty-${i}`} className="bg-white p-2 min-h-[100px] text-gray-300"></div>
                ))}
                
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const dateNum = i + 1;
                  const dateStr = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), dateNum).toISOString().split('T')[0];
                  const dayEvents = groupedAgenda[dateStr] || [];
                  const isToday = dateStr === new Date().toISOString().split('T')[0];
                  
                  return (
                    <div key={dateNum} className="bg-white p-2 min-h-[100px] flex flex-col space-y-1">
                       <span className={`text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full ${isToday ? 'bg-primary text-white' : 'text-gray-700'}`}>
                         {dateNum}
                       </span>
                       <div className="flex-1 space-y-1 overflow-y-auto max-h-24 no-scrollbar">
                         {dayEvents.sort((a,b)=>a.time.localeCompare(b.time)).map(ev => (
                           <div key={ev.id} className="text-xs p-1 rounded bg-blue-50 text-blue-800 border border-blue-100 truncate flex justify-between group">
                             <span>{ev.time} {ev.title}</span>
                             <button onClick={() => removeEvent(ev.id)} className="opacity-0 group-hover:opacity-100 text-red-500 ml-1 shrink-0"><X className="w-3 h-3" /></button>
                           </div>
                         ))}
                       </div>
                    </div>
                  );
                })}
             </div>
          </div>
        )}

        {/* View: List */}
        {viewMode === 'list' && (
          <div className="space-y-8">
             {sortedDates.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No hay actividades programadas.</p>
             ) : (
                sortedDates.map((date) => (
                  <div key={date} className="space-y-3">
                    <h4 className="font-medium text-gray-900 border-b border-gray-100 pb-2">{new Date(date).toLocaleDateString('es-ES', { weekday:'long', year:'numeric', month:'long', day:'numeric'})}</h4>
                    {groupedAgenda[date].sort((a, b) => a.time.localeCompare(b.time)).map((event) => (
                      <div key={event.id} className="flex items-center space-x-4 bg-gray-50 border border-gray-200 p-3 rounded-lg group">
                          <div className="cursor-move text-gray-400 h-full">
                            <GripVertical className="w-5 h-5" />
                          </div>
                          <div className="flex-1 grid grid-cols-6 gap-4">
                            <input 
                              type="date" 
                              value={event.date} 
                              onChange={(e) => updateEvent(event.id, 'date', e.target.value)}
                              className="border border-gray-300 rounded px-2 py-1 bg-white text-sm col-span-1"
                            />
                            <input 
                              type="time" 
                              value={event.time} 
                              onChange={(e) => updateEvent(event.id, 'time', e.target.value)}
                              className="border border-gray-300 rounded px-2 py-1 bg-white text-sm"
                            />
                            <input 
                              type="text" 
                              value={event.title} 
                              onChange={(e) => updateEvent(event.id, 'title', e.target.value)}
                              placeholder="Título"
                              className="col-span-2 border border-gray-300 rounded px-2 py-1 bg-white text-sm font-medium"
                            />
                            <input 
                              type="text" 
                              value={event.location} 
                              onChange={(e) => updateEvent(event.id, 'location', e.target.value)}
                              placeholder="Lugar"
                              className="border border-gray-300 rounded px-2 py-1 bg-white text-sm"
                            />
                            <select 
                                value={event.type}
                                onChange={(e) => updateEvent(event.id, 'type', e.target.value)}
                                className="border border-gray-300 rounded px-2 py-1 bg-white text-sm"
                            >
                              <option value="Deporte">Deporte</option>
                              <option value="Niños">Niños</option>
                              <option value="Entretenimiento">Entretenimiento</option>
                              <option value="General">General</option>
                            </select>
                          </div>
                          <button onClick={() => removeEvent(event.id)} className="text-red-400 hover:text-red-600 p-2">
                            <Trash2 className="w-5 h-5" />
                          </button>
                      </div>
                    ))}
                  </div>
                ))
             )}
          </div>
        )}
      </div>

      {/* Modal Añadir Actividad */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
           <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-6">
             <div className="flex justify-between items-center">
               <h3 className="text-2xl font-bold">Nueva Actividad</h3>
               <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X className="w-6 h-6"/></button>
             </div>
             
             <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                     <label className="text-sm font-medium text-gray-700">Título</label>
                     <input type="text" value={eventForm.title} onChange={e=>setEventForm({...eventForm, title: e.target.value})} className="w-full border border-gray-300 rounded-md px-3 py-2" placeholder="Ej. Yoga Matinal" />
                  </div>
                  <div className="space-y-1">
                     <label className="text-sm font-medium text-gray-700">Tipo</label>
                     <select value={eventForm.type} onChange={e=>setEventForm({...eventForm, type: e.target.value})} className="w-full border border-gray-300 rounded-md px-3 py-2">
                        <option value="Deporte">Deporte</option>
                        <option value="Niños">Niños</option>
                        <option value="Entretenimiento">Entretenimiento</option>
                        <option value="General">General</option>
                     </select>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                     <label className="text-sm font-medium text-gray-700">Fecha de Inicio</label>
                     <input type="date" value={eventForm.date} onChange={e=>setEventForm({...eventForm, date: e.target.value})} className="w-full border border-gray-300 rounded-md px-3 py-2" />
                  </div>
                  <div className="space-y-1">
                     <label className="text-sm font-medium text-gray-700">Hora</label>
                     <input type="time" value={eventForm.time} onChange={e=>setEventForm({...eventForm, time: e.target.value})} className="w-full border border-gray-300 rounded-md px-3 py-2" />
                  </div>
                </div>

                <div className="space-y-1">
                   <label className="text-sm font-medium text-gray-700">Ubicación</label>
                   <input type="text" value={eventForm.location} onChange={e=>setEventForm({...eventForm, location: e.target.value})} className="w-full border border-gray-300 rounded-md px-3 py-2" placeholder="Ej. Piscina Central" />
                </div>

                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-4">
                  <h4 className="text-sm font-semibold flex items-center"><Repeat className="w-4 h-4 mr-2" /> Repetición de Evento</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                       <label className="text-xs font-medium text-gray-500 uppercase">Frecuencia</label>
                       <select value={eventForm.recurrence} onChange={e=>setEventForm({...eventForm, recurrence: e.target.value})} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm">
                          <option value="none">No repetir</option>
                          <option value="weekly">Cada Semana</option>
                          <option value="biweekly">Cada 2 Semanas</option>
                       </select>
                    </div>
                    {eventForm.recurrence !== 'none' && (
                      <div className="space-y-1">
                         <label className="text-xs font-medium text-gray-500 uppercase">Ocurrencias</label>
                         <input type="number" min="1" max="12" value={eventForm.recurrenceCount} onChange={e=>setEventForm({...eventForm, recurrenceCount: parseInt(e.target.value) || 1})} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                         <p className="text-xs text-gray-400">Total de veces a crear</p>
                      </div>
                    )}
                  </div>
                </div>
             </div>
             
             <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100">
                <button onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-600 hover:text-gray-900 font-medium">Cancelar</button>
                <button onClick={handleSaveEvent} className="px-6 py-2 bg-primary text-white rounded-md font-medium hover:bg-primary/90">
                  Guardar Actividad
                </button>
             </div>
           </div>
        </div>
      )}
    </div>
  );
}

