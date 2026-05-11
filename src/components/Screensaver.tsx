import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PowerSquare } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

export default function Screensaver() {
  const { state } = useAppContext();
  const media = state.hotelInfo.screensaverMedia || [];
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (media.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % media.length);
    }, 12000); // Wait 12 seconds
    return () => clearInterval(timer);
  }, [media.length]);

  return (
    <div className="relative h-full w-full bg-black overflow-hidden flex flex-col items-center justify-center">
      {/* Background Attract Loop Image/Video */}
      <AnimatePresence mode="wait">
        {media.length > 0 ? (
          <motion.div
            key={media[currentIndex].id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5 }}
            className="absolute inset-0 z-0 h-full w-full"
          >
            {media[currentIndex].type === 'video' ? (
               <video src={media[currentIndex].url} autoPlay loop muted playsInline className="h-full w-full object-cover opacity-70" />
            ) : (
               <img src={media[currentIndex].url} alt="Hotel Background" className="h-full w-full object-cover opacity-70" />
            )}
          </motion.div>
        ) : (
          <motion.img
            key="fallback"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5 }}
            src={state.hotelInfo.totemBgUrl || 'https://images.unsplash.com/photo-1542314831-c6a4d27ce6a2?auto=format&fit=crop&q=80&w=1080&h=1920'}
            alt="Hotel Background"
            className="absolute inset-0 h-full w-full object-cover opacity-50 z-0"
          />
        )}
      </AnimatePresence>

      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/20 to-black/80 z-0" />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center text-white">
        <h1 className="text-7xl font-serif tracking-widest mb-8 text-center uppercase text-white shadow-black drop-shadow-xl" style={{ color: state.tokens.accentColor }}>
           Bienvenidos
        </h1>
        
        <motion.div
           animate={{ scale: [1, 1.05, 1] }}
           transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
           className="mt-20 flex flex-col items-center space-y-6 bg-black/40 backdrop-blur-md p-10 rounded-[3rem] border border-white/20 shadow-2xl"
        >
          <PowerSquare className="w-24 h-24 text-white" style={{ color: state.tokens.accentColor }} />
          <span className="text-3xl font-medium tracking-widest uppercase">
            Toca la pantalla para empezar
          </span>
        </motion.div>

        <div className="mt-24 flex space-x-6">
           <span className="text-5xl drop-shadow-md">🇬🇧</span>
           <span className="text-5xl drop-shadow-md border-b-4 pb-2" style={{ borderColor: state.tokens.accentColor }}>🇪🇸</span>
           <span className="text-5xl drop-shadow-md">🇩🇪</span>
        </div>
      </div>
    </div>
  );
}
