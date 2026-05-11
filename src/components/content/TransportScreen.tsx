import React, { useState, useEffect } from 'react';
import { PlaneTakeoff, Bus, Clock, MapPin, AlertCircle, Train, Car } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { useApiWithCache } from '../../hooks/useApiWithCache';
import { useAppContext } from '../../context/AppContext';

type TransportTab = 'vuelos' | 'trenes' | 'autobuses' | 'taxis';

export default function TransportScreen({ onRouteClick }: { onRouteClick?: (item: any, type: string) => void }) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeTab, setActiveTab] = useState<TransportTab>('vuelos');
  const { state } = useAppContext();

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const fallbackFlights = [
    { id: 'RYR123', dest: 'London STN', time: '14:30', gate: 'D12', status: 'Embarcando', color: 'text-green-600' },
    { id: 'EZY456', dest: 'Berlin BER', time: '15:15', gate: 'C04', status: 'En hora', color: 'text-gray-600' },
    { id: 'IBE789', dest: 'Madrid MAD', time: '16:00', gate: 'B09', status: 'Retrasado', color: 'text-red-600' },
    { id: 'VLG012', dest: 'Barcelona BCN', time: '16:45', gate: '--', status: 'En hora', color: 'text-gray-600' },
  ];

  const fallbackBuses = [
    { line: 'A32', dest: 'Aeropuerto (Express)', wait: '5 min' },
    { line: '104', dest: 'Palma Centro', wait: '12 min' },
    { line: 'L2', dest: 'Puerto de Alcúdia', wait: '25 min' },
  ];
  
  const fallbackTrains = [
    { line: 'T1', dest: 'Inca', wait: '10 min', status: 'En hora' },
    { line: 'T2', dest: 'Sa Pobla', wait: '25 min', status: 'En hora' },
    { line: 'T3', dest: 'Manacor', wait: '45 min', status: 'Retrasado' },
  ];

  // Simulating API call every 5 minutes (300,000 ms)
  const flights = useApiWithCache('aena-flights', async () => fallbackFlights, fallbackFlights, 300000);
  const buses = useApiWithCache('tib-buses', async () => fallbackBuses, fallbackBuses, 300000);
  const trains = useApiWithCache('tib-trains', async () => fallbackTrains, fallbackTrains, 300000);

  const tabs = [
    { id: 'vuelos', label: 'Vuelos', icon: PlaneTakeoff },
    { id: 'trenes', label: 'Trenes', icon: Train },
    { id: 'autobuses', label: 'Autobuses', icon: Bus },
    { id: 'taxis', label: 'Taxis', icon: Car },
  ] as const;

  return (
    <div className="flex flex-col space-y-6">
      {/* Tabs Header */}
      <div className="flex space-x-4 bg-white p-2 rounded-2xl shadow-sm border border-gray-100 shrink-0">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex flex-col items-center justify-center py-4 rounded-xl transition-all duration-300 relative ${
                isActive ? 'text-primary' : 'text-gray-400 hover:bg-gray-50'
              }`}
            >
              {isActive && (
                <motion.div 
                  layoutId="activeTransportTab" 
                  className="absolute inset-0 bg-primary/10 rounded-xl"
                  initial={false}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex flex-col items-center space-y-2">
                <Icon className={`w-8 h-8 ${isActive ? 'text-primary' : 'text-gray-400'}`} />
                <span className={`text-sm font-bold uppercase tracking-wider ${isActive ? 'text-primary' : 'text-gray-500'}`}>
                  {tab.label}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Content Area */}
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'vuelos' && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center border-b border-gray-100 pb-4">
                    <h3 className="text-3xl font-bold text-text-main flex items-center">
                      Salidas Aeropuerto ({state.hotelLocation.airportCode})
                    </h3>
                    <span className="text-xl text-gray-500 flex items-center">
                       <Clock className="w-5 h-5 mr-2" />
                       Actualizado: {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-5 gap-4 px-4 py-2 text-sm font-bold text-gray-400 uppercase tracking-wider">
                       <div>Hora</div>
                       <div>Destino</div>
                       <div>Vuelo</div>
                       <div>Puerta</div>
                       <div>Estado</div>
                    </div>
                    {flights.map((flight, idx) => (
                       <div 
                         key={idx} 
                         onClick={() => onRouteClick && onRouteClick(flight, 'vuelo')}
                         className="grid grid-cols-5 gap-4 bg-gray-50 p-4 rounded-xl items-center text-xl font-medium text-text-main cursor-pointer hover:bg-gray-100"
                       >
                          <div>{flight.time}</div>
                          <div className="font-bold">{flight.dest}</div>
                          <div className="text-gray-500">{flight.id}</div>
                          <div>{flight.gate}</div>
                          <div className={`${flight.color} font-bold animate-pulse`}>{flight.status}</div>
                       </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'trenes' && (
                 <div className="space-y-6">
                  <div className="flex justify-between items-center border-b border-gray-100 pb-4">
                    <h3 className="text-3xl font-bold text-text-main flex items-center">
                      Red de Trenes y Metro
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 gap-6">
                     {trains.map((train, idx) => (
                        <div 
                           key={idx} 
                           onClick={() => onRouteClick && onRouteClick(train, 'tren')}
                           className="flex items-center justify-between bg-bg-base/50 p-6 rounded-2xl border border-gray-200 cursor-pointer hover:bg-gray-50"
                        >
                           <div className="flex items-center space-x-6">
                              <div className="w-16 h-16 bg-[#FCA311] text-white rounded-xl flex items-center justify-center font-bold text-3xl shadow-md">
                                 {train.line}
                              </div>
                              <div>
                                 <div className="text-2xl font-bold text-text-main">{train.dest}</div>
                                 <div className="text-gray-500 flex items-center mt-1">
                                    <MapPin className="w-4 h-4 mr-1" /> Estación Central
                                 </div>
                              </div>
                           </div>
                           <div className="text-right">
                              <div className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">Próxima Salida</div>
                              <div className="text-4xl font-bold text-accent">{train.wait}</div>
                              <div className={`text-sm mt-1 font-bold ${train.status === 'En hora' ? 'text-green-600' : 'text-red-600'}`}>{train.status}</div>
                           </div>
                        </div>
                     ))}
                  </div>
                </div>
              )}

              {activeTab === 'autobuses' && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center border-b border-gray-100 pb-4">
                    <h3 className="text-3xl font-bold text-text-main flex items-center">
                      Transporte Público y Local
                    </h3>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-6">
                     {buses.map((bus, idx) => (
                        <div 
                           key={idx} 
                           onClick={() => onRouteClick && onRouteClick(bus, 'autobus')}
                           className="flex items-center justify-between bg-bg-base/50 p-6 rounded-2xl border border-gray-200 cursor-pointer hover:bg-gray-50"
                        >
                           <div className="flex items-center space-x-6">
                              <div className="w-16 h-16 bg-[#e63946] text-white rounded-xl flex items-center justify-center font-bold text-3xl shadow-md">
                                 {bus.line}
                              </div>
                              <div>
                                 <div className="text-2xl font-bold text-text-main">{bus.dest}</div>
                                 <div className="text-gray-500 flex items-center mt-1">
                                    <MapPin className="w-4 h-4 mr-1" /> Parada Principal (50m)
                                 </div>
                              </div>
                           </div>
                           <div className="text-right">
                              <div className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">Próximo Bus</div>
                              <div className="text-4xl font-bold text-accent">{bus.wait}</div>
                           </div>
                        </div>
                     ))}
                  </div>
                </div>
              )}

              {activeTab === 'taxis' && (
                <div className="flex flex-col items-center justify-center h-full space-y-8 text-center py-12">
                   <div className="w-32 h-32 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
                     <Car className="w-16 h-16 text-yellow-600" />
                   </div>
                   <h3 className="text-4xl font-bold text-text-main">Servicio de Taxis</h3>
                   <p className="text-2xl text-gray-600 max-w-2xl px-4">
                     Hay una parada de taxis oficial justo en la puerta del hotel. 
                   </p>
                   <div className="bg-blue-50 border border-blue-100 p-8 rounded-2xl max-w-2xl w-full">
                     <div className="flex items-start space-x-4">
                        <AlertCircle className="w-8 h-8 text-blue-500 shrink-0" />
                        <div className="text-left space-y-2">
                          <h4 className="text-2xl font-bold text-blue-900">¿Necesita reservar para otra hora?</h4>
                          <p className="text-xl text-blue-800">
                            Por favor diríjase al mostrador de recepción o escanee el código QR en la parte inferior de la pantalla para pedir uno directamente desde su dispositivo.
                          </p>
                        </div>
                     </div>
                   </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
      </div>
    </div>
  );
}
