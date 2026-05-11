import React, { useState } from 'react';
import { useAppContext } from '../../context/AppContext';

export default function EnvironmentPanel() {
  const { state, updateEnvironment, updateSustainability } = useAppContext();
  const { environment, sustainability } = state;
  const [activeTab, setActiveTab] = useState<'entorno' | 'sostenibilidad'>('entorno');

  const addPOI = () => {
    updateEnvironment({
      pois: [
        ...environment.pois,
        {
          id: Math.random().toString(),
          name: 'Nuevo Punto de Interés',
          description: 'Descripción',
          type: 'monument',
          lat: environment.mapCenter[0],
          lng: environment.mapCenter[1]
        }
      ]
    });
  };

  const addMetric = () => {
    updateSustainability({
      metrics: [
        ...sustainability.metrics,
        {
          id: Math.random().toString(),
          title: 'Nueva Métrica',
          value: '0',
          icon: 'leaf'
        }
      ]
    });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <div>
        <h2 className="text-3xl font-bold mb-2">Entorno y Sostenibilidad</h2>
        <p className="text-gray-600">Configura el mapa, puntos de interés (POIs) y métricas sostenibles.</p>
      </div>

      <div className="flex space-x-4 border-b border-gray-200">
        <button 
          onClick={() => setActiveTab('entorno')} 
          className={`px-4 py-3 font-medium transition-colors ${activeTab === 'entorno' ? 'border-b-2 border-primary text-primary' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Entorno (Mapa)
        </button>
        <button 
          onClick={() => setActiveTab('sostenibilidad')} 
          className={`px-4 py-3 font-medium transition-colors ${activeTab === 'sostenibilidad' ? 'border-b-2 border-primary text-primary' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Sostenibilidad
        </button>
      </div>

      <div className="pt-2">
        {activeTab === 'entorno' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
              <h3 className="text-xl font-semibold border-b border-gray-100 pb-4">Configuración del Mapa</h3>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Centro del Mapa (Lat, Lng)</label>
                  <input 
                     type="text" 
                     value={`${environment.mapCenter[0]}, ${environment.mapCenter[1]}`}
                     onChange={(e) => {
                       const parts = e.target.value.split(',');
                       if(parts.length === 2 && !isNaN(Number(parts[0])) && !isNaN(Number(parts[1]))) {
                         updateEnvironment({ mapCenter: [Number(parts[0]), Number(parts[1])] });
                       }
                     }}
                     className="w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Nivel de Zoom por Defecto</label>
                  <input 
                     type="number" 
                     value={environment.mapZoom}
                     onChange={(e) => updateEnvironment({ mapZoom: Number(e.target.value) })}
                     className="w-full border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
              <div className="flex justify-between items-center border-b border-gray-100 pb-4">
                <h3 className="text-xl font-semibold">Puntos de Interés (POIs)</h3>
                <button 
                  onClick={addPOI}
                  className="bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800 text-sm"
                >
                  Añadir POI
                </button>
              </div>

              <div className="space-y-4">
                {environment.pois.map(poi => (
                  <div key={poi.id} className="border border-gray-200 rounded-xl p-4 flex flex-col space-y-3">
                    <div className="flex justify-between items-start">
                      <input 
                        type="text" 
                        value={poi.name}
                        onChange={(e) => {
                          const newPois = environment.pois.map(p => p.id === poi.id ? { ...p, name: e.target.value } : p);
                          updateEnvironment({ pois: newPois });
                        }}
                        className="font-bold border border-gray-300 rounded-md px-2 py-1 w-1/2"
                      />
                      <button 
                        onClick={() => updateEnvironment({ pois: environment.pois.filter(p => p.id !== poi.id) })}
                        className="text-red-500 hover:text-red-700 text-sm"
                      >
                        Eliminar
                      </button>
                    </div>
                    
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs text-gray-500 uppercase">Latitud</label>
                        <input type="number" step="any" value={poi.lat} onChange={(e) => {
                          const newPois = environment.pois.map(p => p.id === poi.id ? { ...p, lat: Number(e.target.value) } : p);
                          updateEnvironment({ pois: newPois });
                        }} className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm"/>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-gray-500 uppercase">Longitud</label>
                        <input type="number" step="any" value={poi.lng} onChange={(e) => {
                          const newPois = environment.pois.map(p => p.id === poi.id ? { ...p, lng: Number(e.target.value) } : p);
                          updateEnvironment({ pois: newPois });
                        }} className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm"/>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-gray-500 uppercase">Tipo</label>
                        <select value={poi.type} onChange={(e) => {
                          const newPois = environment.pois.map(p => p.id === poi.id ? { ...p, type: e.target.value } : p);
                          updateEnvironment({ pois: newPois });
                        }} className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm">
                          <option value="beach">Playa</option>
                          <option value="monument">Monumento</option>
                          <option value="restaurant">Restaurante</option>
                          <option value="transport">Transporte</option>
                          <option value="info">Información</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-gray-500 uppercase">Descripción</label>
                        <input type="text" value={poi.description} onChange={(e) => {
                          const newPois = environment.pois.map(p => p.id === poi.id ? { ...p, description: e.target.value } : p);
                          updateEnvironment({ pois: newPois });
                        }} className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm"/>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'sostenibilidad' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
               <h3 className="text-xl font-semibold border-b border-gray-100 pb-4">Contenido de Sostenibilidad</h3>
               <div className="space-y-4">
                 <div className="space-y-2">
                   <label className="block text-sm font-medium text-gray-700">Título</label>
                   <input type="text" value={sustainability.title} onChange={(e) => updateSustainability({ title: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2" />
                 </div>
                 <div className="space-y-2">
                   <label className="block text-sm font-medium text-gray-700">Descripción Corta</label>
                   <textarea value={sustainability.description} onChange={(e) => updateSustainability({ description: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 h-20 resize-none" />
                 </div>
               </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
              <div className="flex justify-between items-center border-b border-gray-100 pb-4">
                <h3 className="text-xl font-semibold">Métricas</h3>
                <button onClick={addMetric} className="bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800 text-sm">
                  Añadir Métrica
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {sustainability.metrics.map(metric => (
                  <div key={metric.id} className="border border-gray-200 rounded-xl p-4 space-y-3 relative">
                    <button onClick={() => updateSustainability({ metrics: sustainability.metrics.filter(m => m.id !== metric.id) })} className="absolute top-2 right-2 text-red-500 hover:text-red-700 text-xs font-bold">✕</button>
                    <div className="space-y-1">
                      <label className="text-xs text-gray-500 uppercase">Título de Métrica</label>
                      <input type="text" value={metric.title} onChange={(e) => {
                        const newMetrics = sustainability.metrics.map(m => m.id === metric.id ? { ...m, title: e.target.value } : m);
                        updateSustainability({ metrics: newMetrics });
                      }} className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm"/>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-gray-500 uppercase">Valor (ej. '30%')</label>
                      <input type="text" value={metric.value} onChange={(e) => {
                        const newMetrics = sustainability.metrics.map(m => m.id === metric.id ? { ...m, value: e.target.value } : m);
                        updateSustainability({ metrics: newMetrics });
                      }} className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm font-bold"/>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
