import React, { useState } from 'react';
import { type ContentType } from './TotemLayout';
import { QRCodeSVG } from 'qrcode.react';
import { Clock, Info, ExternalLink, Calendar as CalendarIcon, MapPin, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAppContext, ActivityEvent } from '../context/AppContext';

import TransportScreen from './content/TransportScreen';
import LogisticsScreen from './content/LogisticsScreen';
import SustainabilityScreen from './content/SustainabilityScreen';

const AnimationView = ({ agenda, onEventClick }: { agenda: ActivityEvent[], onEventClick: (event: ActivityEvent) => void }) => {
  const today = new Date().toISOString().split('T')[0];
  const validDates = [...new Set(agenda.map(e => e.date))]
    .filter(d => d >= today)
    .sort();
    
  const [currentIndex, setCurrentIndex] = useState(0);
  
  if (validDates.length === 0) {
    return <p className="text-2xl text-gray-500">No hay eventos programados de hoy en adelante.</p>;
  }

  const currentDate = validDates[currentIndex];
  // Filter events for the selected date
  const selectedEvents = agenda.filter(e => e.date === currentDate).sort((a,b) => a.time.localeCompare(b.time));

  const isToday = currentDate === today;
  // Format date display simply
  const displayDate = isToday ? 'HOY' : new Date(currentDate).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="space-y-8 flex flex-col">
      <div className="flex items-center justify-between border-b border-gray-200 pb-4">
         <h3 className="text-4xl font-bold text-text-main uppercase tracking-wide">
           {displayDate}
         </h3>
         <div className="flex space-x-4">
           <button 
             onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
             disabled={currentIndex === 0}
             className="p-4 rounded-full bg-gray-100 disabled:opacity-30"
           >
             <ChevronLeft className="w-8 h-8" />
           </button>
           <button 
             onClick={() => setCurrentIndex(prev => Math.min(validDates.length - 1, prev + 1))}
             disabled={currentIndex === validDates.length - 1}
             className="p-4 rounded-full bg-gray-100 disabled:opacity-30"
           >
             <ChevronRight className="w-8 h-8" />
           </button>
         </div>
      </div>

      <div className="space-y-4">
         <AnimatePresence mode="wait">
            <motion.div 
               key={currentDate}
               initial={{ opacity: 0, x: 20 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: -20 }}
               className="space-y-4"
            >
               {selectedEvents.map(event => (
                 <div 
                    key={event.id} 
                    onClick={() => onEventClick(event)}
                    className="flex bg-white border border-gray-100 rounded-2xl p-6 shadow-sm items-center cursor-pointer hover:shadow-md transition-shadow"
                 >
                    <div className="w-32 shrink-0 flex flex-col items-center justify-center border-r border-gray-100 pr-6">
                      <span className="text-4xl font-bold text-text-main">{event.time}</span>
                    </div>
                    <div className="flex-1 pl-6 flex flex-col space-y-3">
                      <div className="flex items-center space-x-3">
                         <span className="px-3 py-1 bg-primary text-white text-sm font-semibold rounded-full uppercase tracking-wider">{event.type}</span>
                         <h4 className="text-3xl font-bold text-text-main">{event.title}</h4>
                      </div>
                      <div className="flex space-x-6 text-xl text-gray-500">
                        <div className="flex items-center"><MapPin className="w-6 h-6 mr-2" /> {event.location}</div>
                      </div>
                    </div>
                 </div>
               ))}
            </motion.div>
         </AnimatePresence>
      </div>
    </div>
  );
};

interface ContentScreenProps {
  type: ContentType;
}

export default function ContentScreen({ type }: ContentScreenProps) {
  const { state } = useAppContext();
  const { agenda } = state;
  const [dynamicQrUrl, setDynamicQrUrl] = useState<string | null>(null);
  const [dynamicQrText, setDynamicQrText] = useState<string | null>(null);

  const groupedAgenda = agenda.reduce((acc, event) => {
     if (!acc[event.type]) acc[event.type] = [];
     acc[event.type].push(event);
     return acc;
  }, {} as Record<string, typeof agenda>);

  // Determine header mapping
  let headerImage = '';
  let headerTitle = '';
  let qrUrl = 'https://mihotel.es/info';
  let qrText = 'Escanea este código QR con la cámara de tu teléfono para abrir esta información directamente.';

  switch (type) {
    case 'transport':
      headerImage = 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&q=80&w=800';
      headerTitle = 'Transporte e Itinerarios';
      qrUrl = 'https://maps.google.com/?q=Aeropuerto+de+Palma';
      qrText = 'Escanea para ver horarios en tiempo real y rutas en Google Maps.';
      break;
    case 'animation':
      headerImage = 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&q=80&w=800';
      headerTitle = 'Animación y Eventos';
      qrUrl = dynamicQrUrl || 'https://mihotel.es/agenda.ics';
      qrText = dynamicQrText || 'Escanea para descargar y añadir la agenda a tu calendario.';
      break;
    case 'sustainability':
      headerImage = 'https://images.unsplash.com/photo-1497436072909-60f360e1d4b1?auto=format&fit=crop&q=80&w=800';
      headerTitle = 'Sostenibilidad';
      qrUrl = 'https://mihotel.es/sustainability-report.pdf';
      qrText = 'Escanea para leer nuestro informe completo de impacto ambiental.';
      break;
    case 'logistics':
      headerImage = 'https://images.unsplash.com/photo-1533038590840-1cbea676aeb0?auto=format&fit=crop&q=80&w=800';
      headerTitle = 'Entorno Local y Mar';
      qrUrl = 'https://maps.app.goo.gl/farmacias';
      qrText = 'Escanea para abrir en Maps e iniciar la navegación a tu destino.';
      break;
    case 'services':
      headerImage = state.hotelInfo.heroImageUrl || 'https://images.unsplash.com/photo-1414235077428-338988a2e8c0?auto=format&fit=crop&q=80&w=800';
      headerTitle = 'Instalaciones del Hotel';
      qrUrl = dynamicQrUrl || 'https://mihotel.es/reservas';
      qrText = dynamicQrText || 'Escanea para consultar menús, alérgenos y reservar tu mesa.';
      break;
    case 'hotel':
    default:
      headerImage = state.hotelInfo.heroImageUrl || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=80&w=800';
      headerTitle = `Bienvenido a ${state.hotelLocation.name}`;
      qrUrl = 'https://mihotel.es/guest-folder';
      qrText = 'Escanea para llevar el directorio completo del hotel en tu bolsillo.';
      break;
  }

  return (
    <div className="flex flex-col h-full bg-bg-surface rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
      
      {/* Header Image */}
      <div className="h-[25%] relative w-full shrink-0">
         <img 
            src={headerImage}
            alt="Detalle" 
            className="w-full h-full object-cover" 
         />
         <div className="absolute inset-0 bg-gradient-to-t from-gray-900/80 to-transparent flex items-end p-8">
            <h2 className="text-5xl font-bold text-white tracking-wider">
               {headerTitle}
            </h2>
         </div>
      </div>

      {/* Content Body */}
      <div className="flex flex-col grow p-8 pb-48 space-y-8 overflow-y-auto">
         {type === 'transport' ? (
           <TransportScreen 
             onRouteClick={(item, transportType) => {
               setDynamicQrUrl(`https://mihotel.es/ruta/${transportType}/${item.id || item.line}`);
               setDynamicQrText(`Escanea para abrir la ruta hacia ${item.dest} en tu móvil.`);
             }}
           />
         ) : type === 'logistics' ? (
           <LogisticsScreen 
             onPoiClick={(poi) => {
               setDynamicQrUrl(`https://maps.google.com/?q=${poi.lat},${poi.lng}`);
               setDynamicQrText(`Escanea para ver ${poi.name} en Google Maps y recibir indicaciones.`);
             }}
           />
         ) : type === 'sustainability' ? (
           <SustainabilityScreen />
         ) : type === 'services' ? (
             <div className="grid grid-cols-2 gap-6">
                {state.facilities.map((fac) => (
                  <div 
                    key={fac.id} 
                    onClick={() => {
                        setDynamicQrUrl(`https://mihotel.es/reservas/${fac.id}`);
                        setDynamicQrText(`Escanea para ver la carta y reservar tu sitio en ${fac.title}.`);
                    }}
                    className="relative h-64 rounded-3xl overflow-hidden shadow-sm border border-gray-100 group cursor-pointer bg-gray-900"
                  >
                     <img src={fac.imageUrl} alt={fac.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-80" />
                     <div className="absolute inset-0 bg-gradient-to-t from-gray-900/95 via-gray-900/50 to-transparent flex flex-col justify-end p-6">
                        <div className="flex justify-between items-end mb-2">
                           <h4 className="text-2xl font-bold text-white max-w-[70%]">{fac.title}</h4>
                           <span className="text-primary font-bold bg-white px-3 py-1 rounded-full text-sm shrink-0 whitespace-nowrap">{fac.schedule}</span>
                        </div>
                        <p className="text-gray-200 text-lg line-clamp-2">{fac.description}</p>
                     </div>
                  </div>
                ))}
             </div>
         ) : type === 'animation' ? (
            <AnimationView 
              agenda={agenda}
              onEventClick={(event) => {
                setDynamicQrUrl(`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&location=${encodeURIComponent(event.location)}&details=${encodeURIComponent(event.type)}`);
                setDynamicQrText(`Escanea para añadir el evento ${event.title} directamente a tu calendario.`);
              }}
            />
         ) : (
           <div className="space-y-8">
              <p className="text-3xl text-gray-700 leading-relaxed font-serif">
                 {state.hotelInfo.description}
              </p>
              
              <div className="bg-primary/5 rounded-3xl p-8 border border-primary/10">
                 <h4 className="text-2xl font-bold text-text-main mb-4">Información Rápida</h4>
                 <div className="grid grid-cols-2 gap-6">
                    <div className="flex items-center space-x-4">
                      <div className="w-16 h-16 bg-white rounded-full shadow-sm flex items-center justify-center text-primary">
                        <MapPin className="w-8 h-8" />
                      </div>
                      <div>
                        <div className="text-sm text-gray-500 uppercase tracking-widest font-bold">Ubicación</div>
                        <div className="text-xl text-text-main font-medium">{state.hotelLocation.zipCode} - Zona Costera</div>
                      </div>
                    </div>
                 </div>
              </div>
           </div>
         )}

         {/* Mobile Handoff Section */}
         <div className="mt-auto pt-8 border-t border-gray-100 flex flex-col items-center shrink-0">
            <h3 className="text-2xl font-bold text-text-main mb-6 flex items-center">
              <ExternalLink className="w-8 h-8 mr-3 text-primary" />
              Lleva esta info en tu móvil
            </h3>
            
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex space-x-8 items-center w-full max-w-xl">
               <div className="shrink-0 p-2 bg-white rounded-xl shadow-sm border border-gray-50">
                  <QRCodeSVG value={qrUrl} size={140} level="H" />
               </div>
               <div className="flex flex-col justify-center space-y-4">
                  <p className="text-lg text-gray-600 leading-relaxed">
                     {qrText}
                  </p>
                  <motion.button 
                    whileTap={{ scale: 0.95 }}
                    className="self-start px-8 py-3 bg-text-main text-white rounded-full text-lg font-bold shadow-sm"
                  >
                     Enviar por SMS
                  </motion.button>
               </div>
            </div>
         </div>
      </div>
    </div>
  );
}
