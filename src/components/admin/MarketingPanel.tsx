import React, { useState } from 'react';
import { useAppContext, type HotelLocation, type Promo } from '../../context/AppContext';
import FirebaseUploader from './FirebaseUploader';

export default function MarketingPanel() {
  const { state, updateTokens, updateLocation, updateHotelInfo, updateFacilities, updatePromos, updateSimulatedWeather } = useAppContext();
  const { tokens, hotelLocation } = state;
  const [activeTab, setActiveTab] = useState<'general' | 'instalaciones' | 'promociones' | 'screensaver'>('general');

  const handleTokenChange = (key: keyof typeof tokens, value: string) => {
    updateTokens({ [key]: value });
  };

  const handleLocationChange = (key: keyof HotelLocation, value: string) => {
    updateLocation({ [key]: value });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <div>
        <h2 className="text-3xl font-bold mb-2">Configuración del Tótem</h2>
        <p className="text-gray-600">Personaliza la información, diseño, medios y promociones del tótem interactivo.</p>
      </div>

      <div className="flex space-x-4 border-b border-gray-200">
        <button 
          onClick={() => setActiveTab('general')} 
          className={`px-4 py-3 font-medium transition-colors ${activeTab === 'general' ? 'border-b-2 border-primary text-primary' : 'text-gray-500 hover:text-gray-700'}`}
        >
          General y Diseño
        </button>
        <button 
          onClick={() => setActiveTab('instalaciones')} 
          className={`px-4 py-3 font-medium transition-colors ${activeTab === 'instalaciones' ? 'border-b-2 border-primary text-primary' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Instalaciones
        </button>
        <button 
          onClick={() => setActiveTab('promociones')} 
          className={`px-4 py-3 font-medium transition-colors ${activeTab === 'promociones' ? 'border-b-2 border-primary text-primary' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Promociones
        </button>
        <button 
          onClick={() => setActiveTab('screensaver')} 
          className={`px-4 py-3 font-medium transition-colors ${activeTab === 'screensaver' ? 'border-b-2 border-primary text-primary' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Attract Loop (Screensaver)
        </button>
      </div>

      <div className="pt-2">
        {activeTab === 'general' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
              <h3 className="text-xl font-semibold border-b border-gray-100 pb-4">Simulador de Entorno</h3>
              <p className="text-sm text-gray-500">Permite forzar un clima específico para previsualizar cómo el Smart Signage adapta las promociones en tiempo real.</p>
              
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Clima (Previsualización CMS)</label>
                  <select 
                     value={state.simulatedWeather}
                     onChange={(e) => updateSimulatedWeather(e.target.value as any)}
                     className="w-full border border-gray-300 rounded-md px-3 py-2"
                  >
                     <option value="auto">Automático (API AEMET Real)</option>
                     <option value="sunny">Forzar: Soleado ☀️</option>
                     <option value="cloudy">Forzar: Nublado ☁️</option>
                     <option value="rainy">Forzar: Lluvioso 🌧️</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
              <h3 className="text-xl font-semibold border-b border-gray-100 pb-4">Ubicación del Hotel</h3>
              <p className="text-sm text-gray-500">Esto ajustará los datos obtenidos por las integraciones AENA, TIB y AEMET.</p>
              
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Nombre del Hotel</label>
                  <input 
                     type="text" 
                     value={hotelLocation.name}
                     onChange={(e) => handleLocationChange('name', e.target.value)}
                     className="w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Código Postal</label>
                  <input 
                     type="text" 
                     value={hotelLocation.zipCode}
                     onChange={(e) => handleLocationChange('zipCode', e.target.value)}
                     className="w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Coordenadas GPS</label>
                  <input 
                     type="text" 
                     value={hotelLocation.coordinates}
                     onChange={(e) => handleLocationChange('coordinates', e.target.value)}
                     className="w-full border border-gray-300 rounded-md px-3 py-2 text-gray-500 font-mono text-sm"
                     placeholder="Lat, Lng"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Código Aeropuerto (IATA)</label>
                  <input
                     type="text"
                     value={hotelLocation.airportCode}
                     onChange={(e) => handleLocationChange('airportCode', e.target.value)}
                     className="w-full border border-gray-300 rounded-md px-3 py-2 uppercase font-mono text-sm"
                     maxLength={3}
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Municipio INE (clima AEMET)</label>
                  <input
                     type="text"
                     value={hotelLocation.municipioCode ?? ''}
                     onChange={(e) => handleLocationChange('municipioCode', e.target.value)}
                     className="w-full border border-gray-300 rounded-md px-3 py-2 font-mono text-sm"
                     placeholder="07040 (Palma)"
                     maxLength={5}
                  />
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
              <h3 className="text-xl font-semibold border-b border-gray-100 pb-4">Design Tokens (Marca Blanca)</h3>
              
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Color Primario</label>
                  <div className="flex space-x-2">
                    <input 
                      type="color" 
                      value={tokens.primaryColor} 
                      onChange={(e) => handleTokenChange('primaryColor', e.target.value)}
                      className="h-10 w-10 rounded cursor-pointer"
                    />
                    <input 
                      type="text" 
                      value={tokens.primaryColor}
                      onChange={(e) => handleTokenChange('primaryColor', e.target.value)}
                      className="flex-1 border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Color Secundario / Acento</label>
                   <div className="flex space-x-2">
                    <input 
                      type="color" 
                      value={tokens.accentColor} 
                      onChange={(e) => handleTokenChange('accentColor', e.target.value)}
                      className="h-10 w-10 rounded cursor-pointer"
                    />
                    <input 
                      type="text" 
                      value={tokens.accentColor}
                      onChange={(e) => handleTokenChange('accentColor', e.target.value)}
                      className="flex-1 border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Color Base (Fondo de Pantalla)</label>
                   <div className="flex space-x-2">
                    <input 
                      type="color" 
                      value={tokens.bgBase} 
                      onChange={(e) => handleTokenChange('bgBase', e.target.value)}
                      className="h-10 w-10 rounded cursor-pointer"
                    />
                    <input 
                      type="text" 
                      value={tokens.bgBase}
                      onChange={(e) => handleTokenChange('bgBase', e.target.value)}
                      className="flex-1 border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Color Superficie (Tarjetas)</label>
                   <div className="flex space-x-2">
                    <input 
                      type="color" 
                      value={tokens.bgSurface} 
                      onChange={(e) => handleTokenChange('bgSurface', e.target.value)}
                      className="h-10 w-10 rounded cursor-pointer"
                    />
                    <input 
                      type="text" 
                      value={tokens.bgSurface}
                      onChange={(e) => handleTokenChange('bgSurface', e.target.value)}
                      className="flex-1 border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Tipografía Principal</label>
                  <select 
                     value={tokens.fontFamily}
                     onChange={(e) => handleTokenChange('fontFamily', e.target.value)}
                     className="w-full border border-gray-300 rounded-md px-3 py-2"
                  >
                     <option value='"Playfair Display", serif'>Playfair Display (Serif)</option>
                     <option value='"Montserrat", sans-serif'>Montserrat (Sans-Serif)</option>
                     <option value='"Inter", sans-serif'>Inter (Sans-Serif)</option>
                  </select>
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Radio de Bordes (Border Radius)</label>
                  <input 
                     type="text" 
                     value={tokens.borderRadius}
                     onChange={(e) => handleTokenChange('borderRadius', e.target.value)}
                     className="w-full border border-gray-300 rounded-md px-3 py-2"
                     placeholder="ej. 24px"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
              <h3 className="text-xl font-semibold border-b border-gray-100 pb-4">Información y Recursos del Hotel</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">Descripción Corta</label>
                    <textarea 
                       value={state.hotelInfo.description}
                       onChange={(e) => updateHotelInfo({ description: e.target.value })}
                       className="w-full border border-gray-300 rounded-md px-3 py-2 h-24 resize-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">Logo (Texto o URL corta)</label>
                    <input 
                       type="text" 
                       value={state.hotelInfo.logoUrl}
                       onChange={(e) => updateHotelInfo({ logoUrl: e.target.value })}
                       className="w-full border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">Fondo del Tótem (Imagen)</label>
                    <FirebaseUploader 
                      currentUrl={state.hotelInfo.totemBgUrl}
                      onUploadSuccess={(url) => updateHotelInfo({ totemBgUrl: url })}
                      folder="backgrounds"
                    />
                    {state.hotelInfo.totemBgUrl && <img src={state.hotelInfo.totemBgUrl} className="h-16 w-full object-cover rounded-md mt-2" alt="Fondo" />}
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">Imagen Principal (Sección Hotel)</label>
                    <FirebaseUploader 
                      currentUrl={state.hotelInfo.heroImageUrl}
                      onUploadSuccess={(url) => updateHotelInfo({ heroImageUrl: url })}
                      folder="backgrounds"
                    />
                    {state.hotelInfo.heroImageUrl && <img src={state.hotelInfo.heroImageUrl} className="h-16 w-full object-cover rounded-md mt-2" alt="Hero" />}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'instalaciones' && (
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-xl font-semibold">Instalaciones (Sección Hotel)</h3>
                <p className="text-sm text-gray-500">Añade o modifica los servicios que se muestran dentro de la información del hotel.</p>
              </div>
              <button 
                onClick={() => {
                  updateFacilities([...state.facilities, {
                    id: Math.random().toString(),
                    title: 'Nueva Instalación',
                    description: '',
                    schedule: '08:00 - 20:00',
                    imageUrl: 'https://images.unsplash.com/photo-1542314831-c53cd4b85ca4?w=800&q=80'
                  }]);
                }}
                className="flex items-center space-x-2 text-sm bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800"
              >
                Añadir Instalación
              </button>
            </div>
            
            <div className="space-y-4">
               {state.facilities.map((facility) => (
                 <div key={facility.id} className="border border-gray-200 rounded-xl p-4 flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-6 items-start">
                   <div className="w-full md:w-1/3">
                     <img src={facility.imageUrl} alt={facility.title} className="rounded-lg object-cover h-32 w-full mb-3" />
                     <FirebaseUploader 
                       currentUrl={facility.imageUrl}
                       onUploadSuccess={(url) => updateFacilities(state.facilities.map(f => f.id === facility.id ? { ...f, imageUrl: url } : f))}
                       folder="facilities"
                     />
                   </div>
                   
                   <div className="flex-1 space-y-3 w-full">
                     <div className="flex justify-between items-start">
                       <input 
                         type="text" 
                         value={facility.title}
                         placeholder="Nombre de Instalación"
                         onChange={(e) => updateFacilities(state.facilities.map(f => f.id === facility.id ? { ...f, title: e.target.value } : f))}
                         className="w-2/3 text-lg font-bold border border-gray-300 rounded-md px-3 py-1" 
                       />
                       <button 
                         onClick={() => updateFacilities(state.facilities.filter(f => f.id !== facility.id))}
                         className="text-red-400 hover:text-red-600 text-sm font-medium"
                       >
                         Eliminar
                       </button>
                     </div>
                     
                     <div className="flex items-center space-x-2">
                       <label className="text-xs font-medium text-gray-500 uppercase shrink-0">Horario</label>
                       <input 
                         type="text" 
                         value={facility.schedule}
                         placeholder="Ej. 10:00 - 21:00"
                         onChange={(e) => updateFacilities(state.facilities.map(f => f.id === facility.id ? { ...f, schedule: e.target.value } : f))}
                         className="text-sm border border-gray-300 rounded-md px-3 py-1 w-48"
                       />
                     </div>

                     <textarea 
                       value={facility.description}
                       placeholder="Descripción"
                       onChange={(e) => updateFacilities(state.facilities.map(f => f.id === facility.id ? { ...f, description: e.target.value } : f))}
                       className="w-full text-sm border border-gray-300 rounded-md px-3 py-2 h-16 resize-none" 
                     />
                   </div>
                 </div>
               ))}
            </div>
          </div>
        )}

        {activeTab === 'promociones' && (
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-xl font-semibold">Promociones y Sliders</h3>
                <p className="text-sm text-gray-500">Configura los sliders promocionales que aparecen en el menú principal.</p>
              </div>
              <button 
                onClick={() => {
                  updatePromos([...state.promos, {
                    id: Math.random().toString(),
                    title: 'Nueva Promo',
                    timeSlot: 'all',
                    weatherContext: 'any',
                    imageUrl: 'https://images.unsplash.com/photo-1542314831-c53cd4b85ca4?w=800&q=80',
                    active: true
                  }]);
                }}
                className="flex items-center space-x-2 text-sm bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800"
              >
                Añadir Promo
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               {state.promos.map((promo) => (
                 <div key={promo.id} className="border border-gray-200 rounded-xl p-4 flex flex-col space-y-4">
                   <div className="flex justify-between items-center">
                     <label className="flex items-center space-x-2 text-sm">
                       <input 
                         type="checkbox" 
                         checked={promo.active} 
                         onChange={(e) => {
                           updatePromos(state.promos.map(p => p.id === promo.id ? { ...p, active: e.target.checked } : p));
                         }}
                         className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
                       />
                       <span className="font-medium text-gray-700">Activa</span>
                     </label>
                     <button 
                       onClick={() => updatePromos(state.promos.filter(p => p.id !== promo.id))}
                       className="text-red-400 hover:text-red-600 text-sm"
                     >
                       Eliminar
                     </button>
                   </div>
                   
                   <img src={promo.imageUrl} alt={promo.title} className="rounded-lg object-cover h-40 w-full" />
                   
                   <div className="space-y-3">
                     <div className="space-y-1">
                       <label className="text-xs font-medium text-gray-500 uppercase">Título</label>
                       <input 
                         type="text" 
                         value={promo.title}
                         onChange={(e) => updatePromos(state.promos.map(p => p.id === promo.id ? { ...p, title: e.target.value } : p))}
                         className="w-full text-sm border border-gray-300 rounded-md px-3 py-2" 
                       />
                     </div>
                     <div className="space-y-1">
                       <label className="text-xs font-medium text-gray-500 uppercase">Imagen de Promo</label>
                       <FirebaseUploader 
                         currentUrl={promo.imageUrl}
                         onUploadSuccess={(url) => updatePromos(state.promos.map(p => p.id === promo.id ? { ...p, imageUrl: url } : p))}
                         folder="promos"
                       />
                     </div>
                     <div className="space-y-1">
                       <label className="text-xs font-medium text-gray-500 uppercase">Franja Horaria o Sector</label>
                       <select
                         value={promo.timeSlot}
                         onChange={(e) => updatePromos(state.promos.map(p => p.id === promo.id ? { ...p, timeSlot: e.target.value as Promo['timeSlot'] } : p))}
                         className="w-full text-sm border border-gray-300 rounded-md px-3 py-2"
                       >
                         <option value="all">Siempre Visible</option>
                         <option value="morning">Mañana (Desayunos/Tours)</option>
                         <option value="afternoon">Tarde (Spa/Piscina)</option>
                         <option value="night">Noche (Cena/Shows)</option>
                       </select>
                     </div>
                     <div className="space-y-1">
                       <label className="text-xs font-medium text-gray-500 uppercase">Clima (Smart Signage)</label>
                       <select
                         value={promo.weatherContext || 'any'}
                         onChange={(e) => updatePromos(state.promos.map(p => p.id === promo.id ? { ...p, weatherContext: e.target.value as any } : p))}
                         className="w-full text-sm border border-gray-300 rounded-md px-3 py-2"
                       >
                         <option value="any">Cualquier Clima</option>
                         <option value="sunny">Día Soleado ☀️</option>
                         <option value="cloudy">Día Nublado ☁️</option>
                         <option value="rainy">Día de Lluvia 🌧️</option>
                       </select>
                     </div>
                   </div>
                 </div>
               ))}
            </div>
          </div>
        )}

        {activeTab === 'screensaver' && (
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-xl font-semibold">Attract Loop (Screensaver)</h3>
                <p className="text-sm text-gray-500">Gestiona los videos o imágenes en 4K que se reproducen cuando el tótem no está en uso.</p>
              </div>
              <button 
                onClick={() => {
                  updateHotelInfo({
                    screensaverMedia: [...(state.hotelInfo.screensaverMedia || []), {
                      id: Math.random().toString(),
                      type: 'image',
                      url: 'https://images.unsplash.com/photo-1542314831-c53cd4b85ca4?w=1080&q=80'
                    }]
                  });
                }}
                className="flex items-center space-x-2 text-sm bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800"
              >
                Añadir Recurso
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               {(state.hotelInfo.screensaverMedia || []).map((media) => (
                 <div key={media.id} className="border border-gray-200 rounded-xl p-4 flex flex-col space-y-4">
                   <div className="flex justify-between items-center">
                     <div className="font-medium text-sm text-gray-700 bg-gray-100 px-3 py-1 rounded-full capitalize">{media.type}</div>
                     <button 
                       onClick={() => updateHotelInfo({ screensaverMedia: state.hotelInfo.screensaverMedia.filter(m => m.id !== media.id) })}
                       className="text-red-400 hover:text-red-600 text-sm"
                     >
                       Eliminar
                     </button>
                   </div>
                   
                   <div className="h-48 w-full bg-black rounded-lg overflow-hidden flex items-center justify-center">
                     {media.type === 'video' ? (
                       <video src={media.url} className="h-full w-full object-cover" muted />
                     ) : (
                       <img src={media.url} alt="screensaver" className="h-full w-full object-cover" />
                     )}
                   </div>
                   
                   <div className="space-y-3">
                     <div className="space-y-1">
                       <label className="text-xs font-medium text-gray-500 uppercase">Tipo de Recurso</label>
                       <select
                         value={media.type}
                         onChange={(e) => {
                           const newMedia = [...state.hotelInfo.screensaverMedia];
                           const idx = newMedia.findIndex(m => m.id === media.id);
                           newMedia[idx] = { ...newMedia[idx], type: e.target.value as 'image'|'video' };
                           updateHotelInfo({ screensaverMedia: newMedia });
                         }}
                         className="w-full text-sm border border-gray-300 rounded-md px-3 py-2"
                       >
                         <option value="image">Imagen 4K</option>
                         <option value="video">Vídeo (MP4, WebM)</option>
                       </select>
                     </div>
                     <div className="space-y-1">
                       <label className="text-xs font-medium text-gray-500 uppercase">Archivo ({media.type})</label>
                       <FirebaseUploader 
                         currentUrl={media.url}
                         onUploadSuccess={(url) => {
                           const newMedia = [...state.hotelInfo.screensaverMedia!];
                           const idx = newMedia.findIndex(m => m.id === media.id);
                           newMedia[idx] = { ...newMedia[idx], url: url };
                           updateHotelInfo({ screensaverMedia: newMedia });
                         }}
                         folder="screensavers"
                       />
                     </div>
                   </div>
                 </div>
               ))}
            </div>
            
            {(state.hotelInfo.screensaverMedia?.length === 0) && (
              <div className="text-center py-12 text-gray-500">
                 No hay ningún fondo configurado. El tótem usará un fondo negro por defecto.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
