import React, { useEffect } from 'react';
import { Waves, ThermometerSun, Anchor, MapPin, Compass, Wind } from 'lucide-react';
import { useApiWithCache } from '../../hooks/useApiWithCache';
import { useAppContext } from '../../context/AppContext';
import { MapContainer, TileLayer, Marker, Popup, ZoomControl, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { motion } from 'motion/react';

// Fix for default marker icons in Leaflet with bundlers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom icon for POIs based on type
const getCustomIcon = (type: string, color: string) => {
  let iconColor = color;
  if (type === 'beach') iconColor = '#0EA5E9'; // sky-500
  if (type === 'monument') iconColor = '#8B5CF6'; // violet-500
  if (type === 'restaurant') iconColor = '#F59E0B'; // amber-500
  if (type === 'transport') iconColor = '#10B981'; // emerald-500

  const markerHtmlStyles = `
    background-color: ${iconColor};
    width: 2rem;
    height: 2rem;
    display: block;
    left: -1rem;
    top: -1rem;
    position: relative;
    border-radius: 2rem 2rem 0;
    transform: rotate(45deg);
    border: 2px solid #FFFFFF;
    box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.15);
  `
  
  return L.divIcon({
    className: "custom-pin",
    iconAnchor: [0, 24],
    popupAnchor: [0, -36],
    html: `<span style="${markerHtmlStyles}" />`
  })
};

function MapUpdater() {
  const map = useMap();
  useEffect(() => {
    // Wait for animation to finish, then fix map size
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 400); // slightly longer than Framer Motion transition
    
    // Also invalidate size on window resize
    const onResize = () => map.invalidateSize();
    window.addEventListener('resize', onResize);
    
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
  }, [map]);
  return null;
}

export default function LogisticsScreen({ onPoiClick }: { onPoiClick?: (poi: any) => void }) {
  const { state } = useAppContext();
  const { environment, tokens } = state;

  const maritimeData = useApiWithCache(
    'aemet-maritime',
    async () => ({ temp: '21°C', high: '14:20', low: '20:45', flag: 'VERDE', wave: '0.4m', uv: 'Alto', wind: '12 km/h NE' }),
    { temp: '21°C', high: '14:20', low: '20:45', flag: 'VERDE', wave: '0.4m', uv: 'Alto', wind: '12 km/h NE' },
    300000 // 5 minutes
  );

  return (
    <div className="space-y-8 pt-4">
      {/* Header */}
      <div className="text-center space-y-4 mb-4">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full mb-2" style={{ backgroundColor: `${tokens.primaryColor}15`, color: tokens.primaryColor }}>
             <MapPin className="w-10 h-10" />
          </div>
          <h2 className="text-4xl font-bold text-text-main">Entorno y Condiciones</h2>
          <p className="text-xl text-gray-500 max-w-2xl mx-auto">
            Explora los puntos de interés cercanos y las condiciones marítimas actuales.
          </p>
      </div>

      {/* Mapa del Entorno Interactivo */}
      <motion.div 
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
         transition={{ delay: 0.1 }}
         className="bg-white p-3 rounded-[2rem] shadow-md border border-gray-100 flex-shrink-0"
         style={{ borderColor: `${tokens.primaryColor}30` }}
      >
         <div className="h-[400px] w-full rounded-[1.5rem] overflow-hidden relative z-0">
            <MapContainer 
               center={environment.mapCenter} 
               zoom={environment.mapZoom} 
               style={{ height: '100%', width: '100%', zIndex: 0 }}
               zoomControl={false}
               attributionControl={false} // Cleaner look for a kiosk
            >
              <MapUpdater />
              <TileLayer
                url={`https://{s}.basemaps.cartocdn.com/${environment.mapColor || 'rastertiles/voyager'}/{z}/{x}/{y}{r}.png`}
              />
              <ZoomControl position="bottomright" />
              {/* Hotel Marker (Center) */}
              <Marker position={environment.mapCenter} icon={getCustomIcon('hotel', tokens.accentColor)}>
                 <Popup className="font-sans font-bold">
                    <strong className="text-lg" style={{ color: tokens.primaryColor }}>Nuestro Hotel</strong><br/>
                    <span className="text-gray-600 font-normal">Ubicación Actual</span>
                 </Popup>
              </Marker>
              
              {/* POI Markers */}
              {environment.pois.map(poi => (
                 <Marker 
                    key={poi.id} 
                    position={[poi.lat, poi.lng]} 
                    icon={getCustomIcon(poi.type, tokens.primaryColor)}
                    eventHandlers={{ click: () => onPoiClick && onPoiClick(poi) }}
                 >
                    <Popup className="font-sans shadow-lg rounded-xl overflow-hidden min-w-[200px]">
                       <div className="border-b pb-2 mb-2" style={{ borderColor: `${tokens.primaryColor}20` }}>
                         <strong className="text-lg font-bold text-gray-800">{poi.name}</strong>
                       </div>
                       <span className="text-gray-600 text-sm block mb-3 leading-tight">{poi.description}</span>
                       <span className="inline-block px-3 py-1 text-xs font-bold text-white rounded-full capitalize shadow-sm" style={{ backgroundColor: tokens.primaryColor }}>
                         {poi.type === 'beach' ? 'Playa' : (poi.type === 'monument' ? 'Monumento' : poi.type)}
                       </span>
                    </Popup>
                 </Marker>
              ))}
            </MapContainer>
         </div>
      </motion.div>

      {/* Información Marítima (AEMET / Puertos) */}
      <motion.div 
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
         transition={{ delay: 0.2 }}
         className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 space-y-6 flex-grow"
      >
         <h3 className="text-2xl font-bold flex items-center mb-6" style={{ color: tokens.primaryColor }}>
           <Anchor className="w-6 h-6 mr-3" />
           Estado del Mar y Mareas
         </h3>

         <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Temperatura del Agua */}
            <div className="bg-gray-50/80 p-6 rounded-2xl border border-gray-100 flex flex-col items-center justify-center text-center hover:bg-white hover:shadow-md transition-all duration-300">
               <div className="mb-3" style={{ color: tokens.accentColor }}>
                  <ThermometerSun className="w-10 h-10" />
               </div>
               <div className="text-4xl font-bold text-text-main tabular-nums">{maritimeData.temp}</div>
               <div className="text-gray-500 font-medium uppercase tracking-wider text-xs mt-2">Temp. del Agua</div>
            </div>

            {/* Mareas */}
            <div className="bg-gray-50/80 p-6 rounded-2xl border border-gray-100 flex flex-col items-center justify-center text-center hover:bg-white hover:shadow-md transition-all duration-300">
               <div className="mb-3" style={{ color: tokens.primaryColor }}>
                  <Waves className="w-10 h-10" />
               </div>
               <div className="flex flex-col space-y-2 w-full px-4">
                 <div className="text-xl font-bold text-text-main flex items-center justify-between">
                   <span className="text-gray-400 text-xs tracking-widest uppercase">Pleamar</span>
                   <span>{maritimeData.high}</span>
                 </div>
                 <div className="border-t border-gray-200/60 pt-2" />
                 <div className="text-xl font-bold text-text-main flex items-center justify-between">
                   <span className="text-gray-400 text-xs tracking-widest uppercase">Bajamar</span>
                   <span>{maritimeData.low}</span>
                 </div>
               </div>
            </div>

            {/* Viento y Olas */}
            <div className="bg-gray-50/80 p-6 rounded-2xl border border-gray-100 flex flex-col items-center justify-center text-center hover:bg-white hover:shadow-md transition-all duration-300">
               <div className="mb-3" style={{ color: tokens.accentColor }}>
                  <Wind className="w-10 h-10" />
               </div>
               <div className="text-2xl font-bold text-text-main">{maritimeData.wind}</div>
               <div className="text-gray-500 font-medium uppercase tracking-wider text-xs mt-2">Viento / Olas ({maritimeData.wave})</div>
            </div>
         </div>
         
         <div className="bg-gray-50 border border-gray-100 p-6 rounded-2xl flex items-center space-x-6 mt-6">
             <div className="font-bold px-4 py-2 rounded-lg text-sm shrink-0 flex items-center uppercase tracking-wide bg-green-100 text-green-700 shadow-sm">
               Bandera {maritimeData.flag}
             </div>
             <p className="text-gray-600 text-base leading-relaxed border-l-2 pl-6" style={{ borderColor: `${tokens.primaryColor}30` }}>
                Condiciones actuales del mar. Índice UV: <strong className="text-gray-800">{maritimeData.uv}</strong>. Se recomienda el uso de protección solar y seguir siempre las indicaciones de los socorristas.
             </p>
         </div>
      </motion.div>
    </div>
  );
}
