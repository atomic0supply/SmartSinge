import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Delete, Link2, Loader2, MonitorSmartphone } from 'lucide-react';
import { resolvePairingCode, storeScreenId } from '../services/screens';

const KEYS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.split('');
const CODE_LENGTH = 6;

/**
 * Pantalla táctil de emparejamiento del tótem físico: el instalador teclea el
 * código de 6 caracteres generado en el CMS y el dispositivo queda vinculado
 * a su documento `screens/{screenId}` (persistido en localStorage).
 */
export default function PairingScreen() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pressKey = (key: string) => {
    setError(null);
    setCode((prev) => (prev.length < CODE_LENGTH ? prev + key : prev));
  };

  const backspace = () => {
    setError(null);
    setCode((prev) => prev.slice(0, -1));
  };

  const confirm = async () => {
    if (code.length !== CODE_LENGTH || busy) return;
    setBusy(true);
    setError(null);
    try {
      const screenId = await resolvePairingCode(code);
      if (!screenId) {
        setError('Código no válido o caducado. Genera uno nuevo en el CMS.');
        setCode('');
        return;
      }
      storeScreenId(screenId);
      navigate(`/s/${screenId}`, { replace: true });
    } catch (err) {
      console.error('[pairing] error al resolver el código:', err);
      setError('No se pudo comprobar el código. Revisa la conexión.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full min-h-screen w-full flex-col items-center justify-center bg-slate-950 px-8 text-white">
      <div className="mb-10 flex flex-col items-center text-center">
        <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-white/10">
          <MonitorSmartphone className="h-10 w-10" />
        </div>
        <h1 className="text-4xl font-bold tracking-wide">Emparejar pantalla</h1>
        <p className="mt-2 max-w-md text-lg text-white/60">
          Introduce el código de 6 caracteres generado en el panel de administración.
        </p>
      </div>

      {/* Código introducido */}
      <div className="mb-8 flex space-x-3">
        {Array.from({ length: CODE_LENGTH }).map((_, i) => (
          <div
            key={i}
            className={`flex h-20 w-16 items-center justify-center rounded-2xl border-2 text-4xl font-bold ${
              i < code.length ? 'border-white bg-white/10' : 'border-white/25'
            }`}
          >
            {code[i] ?? ''}
          </div>
        ))}
      </div>

      {error && <p className="mb-6 rounded-xl bg-red-500/20 px-6 py-3 text-lg text-red-200">{error}</p>}

      {/* Teclado táctil */}
      <div className="grid max-w-xl grid-cols-8 gap-3">
        {KEYS.map((key) => (
          <motion.button
            key={key}
            whileTap={{ scale: 0.9 }}
            onClick={() => pressKey(key)}
            className="flex h-14 w-14 items-center justify-center rounded-xl bg-white/10 text-2xl font-semibold hover:bg-white/20"
          >
            {key}
          </motion.button>
        ))}
      </div>

      <div className="mt-8 flex items-center space-x-4">
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={backspace}
          className="flex h-16 items-center space-x-2 rounded-full bg-white/10 px-8 text-xl hover:bg-white/20"
        >
          <Delete className="h-6 w-6" />
          <span>Borrar</span>
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={confirm}
          disabled={code.length !== CODE_LENGTH || busy}
          className="flex h-16 items-center space-x-2 rounded-full bg-white px-10 text-xl font-semibold text-slate-950 disabled:opacity-40"
        >
          {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <Link2 className="h-6 w-6" />}
          <span>Conectar</span>
        </motion.button>
      </div>
    </div>
  );
}
