import React from 'react';
import { Leaf, Droplet, Zap, Award, Recycle, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { useAppContext } from '../../context/AppContext';

function renderIcon(iconName: string, className: string) {
  switch (iconName) {
    case 'recycle': return <Recycle className={className} />;
    case 'sun': return <Sun className={className} />;
    case 'droplet': return <Droplet className={className} />;
    case 'zap': return <Zap className={className} />;
    default: return <Leaf className={className} />;
  }
}

export default function SustainabilityScreen() {
  const { state } = useAppContext();
  const { sustainability } = state;

  return (
    <div className="space-y-8 pt-8">
       <div className="text-center space-y-4 mb-4">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-100 rounded-full text-emerald-600 mb-2">
             <Leaf className="w-10 h-10" />
          </div>
          <h2 className="text-4xl font-bold text-text-main">{sustainability.title}</h2>
          <p className="text-xl text-gray-500 max-w-2xl mx-auto">
            {sustainability.description}
          </p>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sustainability.metrics.map((metric, i) => (
            <motion.div 
               key={metric.id}
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ delay: 0.1 * i }}
               className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-col justify-center items-center text-center space-y-4 relative overflow-hidden"
            >
               <div className="absolute -bottom-10 -right-10 text-primary opacity-10">
                 {renderIcon(metric.icon, "w-48 h-48")}
               </div>
               <div className="relative z-10 flex flex-col items-center">
                  <div className="p-4 bg-primary/10 rounded-full text-primary mb-2">
                     {renderIcon(metric.icon, "w-8 h-8")}
                  </div>
                  <h4 className="text-gray-500 uppercase tracking-widest font-bold text-xs">{metric.title}</h4>
                  <div className="text-5xl font-bold text-primary my-2">{metric.value}</div>
               </div>
            </motion.div>
          ))}
       </div>

       {/* Banner Certificaciones */}
       <div className="mt-8 flex justify-center space-x-6">
          <div className="flex items-center space-x-3 bg-white px-6 py-4 rounded-2xl shadow-sm border border-gray-100">
             <Award className="w-8 h-8 text-primary" />
             <span className="text-lg font-bold text-gray-700">Certificación Bioscore</span>
          </div>
          <div className="flex items-center space-x-3 bg-white px-6 py-4 rounded-2xl shadow-sm border border-gray-100">
             <Leaf className="w-8 h-8 text-primary" />
             <span className="text-lg font-bold text-gray-700">Green Key</span>
          </div>
       </div>
    </div>
  );
}
