import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { type ContentType } from './TotemLayout';
import { Building2, Utensils, CalendarDays, Bus, MapPin, Leaf, CloudRain, Sun, Cloud } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useApiWithCache } from '../hooks/useApiWithCache';

interface MainMenuProps {
  onSelect: (type: ContentType) => void;
}

const MENU_ITEMS = [
  { id: 'hotel' as ContentType, title: 'El Hotel', icon: Building2 },
  { id: 'services' as ContentType, title: 'Instalaciones', icon: Utensils },
  { id: 'animation' as ContentType, title: 'Animación', icon: CalendarDays },
  { id: 'transport' as ContentType, title: 'Vuelos y Rutas', icon: Bus },
  { id: 'logistics' as ContentType, title: 'Entorno y Mareas', icon: MapPin },
  { id: 'sustainability' as ContentType, title: 'Sostenibilidad', icon: Leaf }
];

export default function MainMenu({ onSelect }: MainMenuProps) {
  const { state } = useAppContext();
  
  // Smart Signage Logic: Mock API Response for weather
  const mockWeatherApi = async () => {
    // In a real app we'd call AEMET here. Let's return sunny mostly, or random.
    return { condition: 'sunny' as 'sunny'|'rainy'|'cloudy' };
  };
  const weatherData = useApiWithCache('aemet-weather-main', mockWeatherApi, { condition: 'sunny' as 'sunny'|'rainy'|'cloudy' });
  
  // Resolve actual context
  const actualWeather = state.simulatedWeather === 'auto' ? weatherData.condition : state.simulatedWeather;
  
  const currentHour = new Date().getHours();
  let currentSlot = 'morning';
  if (currentHour >= 12 && currentHour < 19) currentSlot = 'afternoon';
  else if (currentHour >= 19) currentSlot = 'night';

  const allActivePromos = state.promos.filter(p => p.active);
  
  const targetedPromos = allActivePromos.filter(p => {
    const timeMatch = p.timeSlot === 'all' || p.timeSlot === currentSlot;
    const weatherMatch = !p.weatherContext || p.weatherContext === 'any' || p.weatherContext === actualWeather;
    return timeMatch && weatherMatch;
  });

  // Fallback to all active if no targeted promos found
  const promos = targetedPromos.length > 0 ? targetedPromos : allActivePromos;

  const [currentPromo, setCurrentPromo] = useState(0);

  useEffect(() => {
    setCurrentPromo(0); // reset if list changes
    if (promos.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentPromo(prev => (prev + 1) % promos.length);
    }, 6000); // Rotate every 6s
    return () => clearInterval(interval);
  }, [promos.length]);

  const WeatherIcon = actualWeather === 'sunny' ? Sun : (actualWeather === 'rainy' ? CloudRain : Cloud);

  return (
    <div className="flex flex-col h-full w-full space-y-6">
      
      {/* Slider Area (35% approx) */}
      {promos.length > 0 && (
         <div className="h-[35%] w-full rounded-3xl overflow-hidden shadow-sm border border-gray-100 relative shrink-0">
           <AnimatePresence mode="wait">
             <motion.div
               key={promos[currentPromo].id}
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               transition={{ duration: 1 }}
               className="absolute inset-0 w-full h-full"
             >
                <img src={promos[currentPromo].imageUrl} alt="Promo" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-gray-900/90 via-gray-900/40 to-transparent flex items-end p-8">
                  <h3 className="text-4xl font-bold text-white tracking-wide">{promos[currentPromo].title}</h3>
                </div>
             </motion.div>
           </AnimatePresence>
           
           {/* Smart Signage Indicator */}
           <div className="absolute top-4 right-4 bg-black/40 backdrop-blur-md rounded-full px-4 py-2 border border-white/20 flex items-center space-x-2 text-white">
             <WeatherIcon className="w-5 h-5 text-yellow-300" />
             <span className="text-sm font-medium tracking-wide uppercase">{actualWeather === 'rainy' ? 'Plan de Lluvia Activo' : 'Clima Ideal'}</span>
           </div>

           {/* Slider Dots */}
           {promos.length > 1 && (
             <div className="absolute bottom-4 left-0 right-0 flex justify-center space-x-2 z-10">
                {promos.map((_, idx) => (
                  <div 
                    key={idx} 
                    className={`h-2 rounded-full transition-all duration-300 ${idx === currentPromo ? 'bg-white w-8' : 'bg-white/50 w-2'}`}
                  />
                ))}
             </div>
           )}
         </div>
      )}

      {/* Grid Area - takes remaining space */}
      <div className="grid grid-cols-2 grid-rows-3 gap-6 grow">
        {MENU_ITEMS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
               key={idx}
               whileTap={{ scale: 0.95 }}
               onClick={() => onSelect(item.id)}
               className="bg-white/85 backdrop-blur-xl rounded-3xl border border-white shadow-lg flex flex-col items-center justify-center space-y-4 cursor-pointer hover:bg-white transition-colors"
            >
               <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center shadow-inner">
                  <Icon className="w-12 h-12 text-primary" />
               </div>
               <h2 className="text-2xl font-bold tracking-wide text-text-main">{item.title}</h2>
            </motion.div>
          );
        })}
      </div>
      
    </div>
  );
}
