import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { Cloud, CloudRain, Info, Sun, AlertTriangle } from 'lucide-react';
import { useIdleTimeout } from '../hooks/useIdleTimeout';
import { useWeather } from '../services/weather';
import { track } from '../services/analytics';
import Screensaver from './Screensaver';
import MainMenu from './MainMenu';
import ContentScreen from './ContentScreen';
import { useAppContext } from '../context/AppContext';
import { resolveTheme, themeToCssVars } from '../themes/applyTheme';
import { useFontLoader } from '../themes/useFontLoader';
import type { Screen } from '../types/models';

export type ScreenState = 'screensaver' | 'home' | 'content';
export type ContentType = 'hotel' | 'services' | 'logistics' | 'transport' | 'animation' | 'sustainability' | null;
type Lang = 'es' | 'en' | 'de';

interface TotemLayoutProps {
  /** Perfil de pantalla física (orientación, tema…); ausente en modo legacy. */
  screen?: Screen | null;
}

export default function TotemLayout({ screen: screenProfile }: TotemLayoutProps) {
  const [screen, setScreen] = useState<ScreenState>('screensaver');
  const [activeContent, setActiveContent] = useState<ContentType>(null);
  const [time, setTime] = useState(new Date());
  const [lang, setLang] = useState<Lang>('es');

  const { state } = useAppContext();
  const { tokens, activeBanner, hotelLocation } = state;
  const weather = useWeather(hotelLocation.municipioCode);

  // Update clock every minute
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Return to screensaver after 60s of inactivity
  useIdleTimeout(() => {
    setScreen('screensaver');
    setActiveContent(null);
    setLang('es'); // Reset language on timeout
  }, 60000);

  const handleMenuSelect = (content: ContentType) => {
    setActiveContent(content);
    setScreen('content');
    if (content) track('totem_section_open', { section: content });
  };

  const handleLangSelect = (next: Lang) => {
    setLang(next);
    track('totem_language', { lang: next });
  };

  const handleHomeBtn = () => {
    setScreen('home');
    setActiveContent(null);
  };

  const isLandscape = screenProfile?.orientation === 'landscape';

  // Preset de la pantalla > tokens custom del perfil de contenido.
  const theme = resolveTheme(screenProfile, tokens);
  useFontLoader(screenProfile?.themeId);

  const totemStyles = {
    ...themeToCssVars(theme),
    aspectRatio: isLandscape ? '16/9' : '9/16'
  } as React.CSSProperties;

  return (
    <div className="flex h-full w-full items-center justify-center bg-black">
      {/* Aspect Ratio Enforcer: 9:16 portrait (por defecto) o 16:9 landscape */}
      <div
        className={`relative flex h-full w-full flex-col overflow-hidden bg-bg-base shadow-2xl overflow-y-auto ${
          isLandscape ? 'max-h-[1080px] max-w-[1920px]' : 'max-h-[1920px] max-w-[1080px]'
        }`}
        style={totemStyles}
      >
        
        {/* Active Banner Overlay */}
        <AnimatePresence>
          {activeBanner && screen !== 'screensaver' && (
             <motion.div 
               initial={{ y: -100 }}
               animate={{ y: 0 }}
               exit={{ y: -100 }}
               className="absolute top-0 left-0 w-full z-[100] bg-red-600 text-white p-6 shadow-xl flex items-center justify-center space-x-4"
             >
                <AlertTriangle className="w-10 h-10 animate-pulse" />
                <span className="text-3xl font-bold uppercase tracking-wider">{activeBanner[lang]}</span>
             </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {screen === 'screensaver' ? (
            <motion.div
              key="screensaver"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8 }}
              className="absolute inset-0 z-50 cursor-pointer"
              onClick={() => setScreen('home')}
            >
              <Screensaver />
            </motion.div>
          ) : (
            <motion.div
              key="interface"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="flex h-full flex-col relative z-0"
            >
              {/* Background Image across the entire interface */}
              <div 
                className="absolute inset-0 z-[-1]"
                style={{
                  backgroundImage: `url(${state.hotelInfo.totemBgUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                <div
                  className="absolute inset-0"
                  style={{ backgroundColor: theme.overlayColor, opacity: theme.overlayOpacity }}
                />
              </div>

              <div className="h-[12%] w-full shrink-0 flex flex-col justify-center px-8 bg-gradient-to-b from-black/80 via-black/50 to-transparent text-center relative z-10 text-white pb-4">
                <div className="flex items-center justify-between w-full h-full">
                   <div className="text-left w-1/3">
                     <p className="text-4xl font-light leading-none drop-shadow-md">{format(time, 'HH:mm')}</p>
                     <p className="text-white/70 text-sm uppercase tracking-widest mt-1 drop-shadow-sm">{format(time, 'MMM dd, yyyy')}</p>
                   </div>
                   
                   <div className="flex flex-col items-center justify-center w-1/3 drop-shadow-md">
                      {state.hotelInfo.logoUrl.startsWith('http') ? (
                        <img src={state.hotelInfo.logoUrl} alt="Logo" className="max-h-16 object-contain drop-shadow-lg" />
                      ) : (
                        <div className="flex items-center space-x-3">
                          <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center shadow-lg">
                            <span className="text-white font-serif text-2xl">{state.hotelInfo.logoUrl || hotelLocation.name.charAt(0)}</span>
                          </div>
                          <h1 className="font-serif text-2xl tracking-wide">{hotelLocation.name}</h1>
                        </div>
                      )}
                   </div>

                   <div className="text-right w-1/3">
                     <div className="flex items-center justify-end space-x-2 text-2xl font-medium drop-shadow-md">
                       {weather.condition === 'sunny' ? (
                         <Sun className="h-6 w-6 text-primary" />
                       ) : weather.condition === 'rainy' ? (
                         <CloudRain className="h-6 w-6 text-primary" />
                       ) : (
                         <Cloud className="h-6 w-6 text-primary" />
                       )}
                       <span>{weather.tempC !== undefined ? `${Math.round(weather.tempC)}°C` : '—'}</span>
                     </div>
                     <p className="text-white/70 text-sm uppercase tracking-widest mt-1 drop-shadow-sm">CP: {hotelLocation.zipCode}</p>
                   </div>
                </div>
              </div>

              {/* MIDDLE ZONE - Interactive Area */}
              <div className="h-[78%] w-full grow overflow-hidden relative z-10 pt-4 pb-8">
                <div className="relative z-10 h-full w-full">
                  <AnimatePresence mode="wait">
                    {screen === 'home' ? (
                       <motion.div
                         key="home-grid"
                         initial={{ opacity: 0, scale: 0.95 }}
                         animate={{ opacity: 1, scale: 1 }}
                         exit={{ opacity: 0, y: -20 }}
                         transition={{ duration: 0.3 }}
                         className="h-full w-full px-8 flex items-center"
                       >
                          <MainMenu onSelect={handleMenuSelect} />
                       </motion.div>
                    ) : (
                       <motion.div
                         key="content-view"
                         initial={{ opacity: 0, x: 50 }}
                         animate={{ opacity: 1, x: 0 }}
                         exit={{ opacity: 0, x: -50 }}
                         transition={{ duration: 0.3 }}
                         className="h-full w-full px-6 sm:px-8 overflow-hidden flex"
                       >
                         {/* Notice that ContentScreen is typically white so we add a slightly translucent wrapper if needed */}
                         <div className="bg-white/95 backdrop-blur-xl w-full h-full rounded-[3rem] shadow-2xl overflow-hidden border border-white flex flex-col">
                           <ContentScreen type={activeContent} />
                         </div>
                       </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* BOTTOM ZONE - Navigation & Accessibility */}
              <div className="h-[10%] w-full shrink-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent px-8 flex items-center justify-between z-10 text-white pt-4">
                
                {screen !== 'home' ? (
                  <motion.button
                    whileTap={{ scale: 0.90 }}
                    onClick={handleHomeBtn}
                    className="flex h-16 px-8 items-center justify-center space-x-3 rounded-full bg-white/20 backdrop-blur-md text-white border border-white/40 shadow-lg hover:bg-white/30 transition-colors"
                  >
                    <span className="text-lg font-medium uppercase tracking-widest drop-shadow-md">Atrás / Home</span>
                  </motion.button>
                ) : (
                  <div className="flex items-center space-x-4 text-white/80 drop-shadow-md">
                    <Info className="h-6 w-6" />
                    <span className="text-lg font-serif italic">Toque cualquier opción para ver el detalle</span>
                  </div>
                )}

                <div className="flex space-x-6 items-center flex-1 justify-end">
                   <motion.button 
                     whileTap={{ scale: 0.9 }} 
                     onClick={() => handleLangSelect('en')}
                     className={`flex items-center space-x-2 transition-opacity ${lang === 'en' ? 'opacity-100 font-bold' : 'opacity-60 hover:opacity-100'}`}
                   >
                     <span className={`text-3xl drop-shadow-lg ${lang === 'en' ? 'scale-125 transition-transform border-b-2 border-primary pb-1' : ''}`}>🇬🇧</span>
                   </motion.button>

                   <motion.button 
                     whileTap={{ scale: 0.9 }} 
                     onClick={() => handleLangSelect('es')}
                     className={`flex items-center space-x-2 transition-opacity ${lang === 'es' ? 'opacity-100 font-bold' : 'opacity-60 hover:opacity-100'}`}
                   >
                     <span className={`text-3xl drop-shadow-lg ${lang === 'es' ? 'scale-125 transition-transform border-b-2 border-primary pb-1' : ''}`}>🇪🇸</span>
                   </motion.button>

                   <motion.button 
                     whileTap={{ scale: 0.9 }} 
                     onClick={() => handleLangSelect('de')}
                     className={`flex items-center space-x-2 transition-opacity ${lang === 'de' ? 'opacity-100 font-bold' : 'opacity-60 hover:opacity-100'}`}
                   >
                     <span className={`text-3xl drop-shadow-lg ${lang === 'de' ? 'scale-125 transition-transform border-b-2 border-primary pb-1' : ''}`}>🇩🇪</span>
                   </motion.button>
                </div>

              </div>

            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
