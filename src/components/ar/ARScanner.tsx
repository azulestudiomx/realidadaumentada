import React, { useEffect, useRef, useState } from 'react';
import { useARStore } from '../../store/useARStore';
import { Camera, RefreshCcw, ShieldCheck, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const ARScanner: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { setScanning, setCameraEnabled, isCameraEnabled, isScanning } = useARStore();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;

    async function setupCamera() {
      if (!isCameraEnabled) return;
      console.log("Intentando iniciar cámara...");
      
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError("Tu navegador no soporta el acceso a la cámara. Intenta con Chrome o Safari actualizado.");
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { 
            facingMode: 'environment', 
            width: { ideal: 1280 }, 
            height: { ideal: 720 } 
          }
        });
        
        console.log("Stream obtenido exitosamente");
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          // Forzar el play para evitar que se quede congelado en móviles
          await videoRef.current.play().catch(e => console.error("Error al reproducir video:", e));
          setScanning(true);
          setError(null);
        }
      } catch (err: any) {
        console.error("Camera access error:", err);
        if (err.name === 'NotAllowedError') {
          setError("Permiso denegado. Por favor, permite el acceso a la cámara en los ajustes de tu navegador.");
        } else {
          setError(`Error de cámara: ${err.message || 'Desconocido'}`);
        }
        setCameraEnabled(false);
      }
    }

    setupCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      setScanning(false);
    };
  }, [isCameraEnabled, setScanning, setCameraEnabled]);

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden bg-[#0a0a0c]">
      {isCameraEnabled ? (
         <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="absolute top-0 left-0 w-full h-full object-cover grayscale-[0.2] contrast-[1.1]"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-black to-slate-900 border border-white/5">
          <div className="w-20 h-20 bg-blue-600/10 rounded-full flex items-center justify-center border border-blue-500/20 mb-6">
            <Camera className="text-blue-400 opacity-40" size={32} />
          </div>
          <h3 className="text-white font-display text-lg font-light mb-2">Sensor de Realidad Virtual</h3>
          <p className="text-slate-500 text-xs uppercase tracking-[0.2em] mb-8">El sistema de tracking está en espera</p>
          <button 
            onClick={() => setCameraEnabled(true)}
            className="px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-2xl text-xs tracking-widest uppercase transition-all shadow-xl shadow-blue-600/20 active:scale-95"
          >
            Activar Motor de Tracking
          </button>
        </div>
      )}
      
      {/* HUD Holográfico */}
      {isCameraEnabled && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-0 w-full h-full border-[1px] border-white/5" />
          
          <div className="absolute top-10 left-10 w-8 h-8 border-t border-l border-blue-500/50" />
          <div className="absolute top-10 right-10 w-8 h-8 border-t border-r border-blue-500/50" />
          <div className="absolute bottom-10 left-10 w-8 h-8 border-b border-l border-blue-500/50" />
          <div className="absolute bottom-10 right-10 w-8 h-8 border-b border-r border-blue-500/50" />

          <motion.div
            animate={{ top: ['10%', '90%', '10%'] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            className="absolute left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-blue-500/40 to-transparent"
          />
        </div>
      )}

      {/* Control Manual para Apagar */}
      {isCameraEnabled && (
        <button 
          onClick={() => setCameraEnabled(false)}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 px-6 py-3 bg-red-600/80 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-widest rounded-xl hover:bg-red-500 transition-all z-50 shadow-2xl"
        >
          Desactivar Sensor
        </button>
      )}

      <div className="absolute top-10 left-1/2 -translate-x-1/2 z-20">
        <AnimatePresence mode="wait">
          {error && (
            <div className="px-6 py-3 bg-red-500/80 backdrop-blur-md rounded-xl text-white text-xs font-bold uppercase tracking-widest">
              {error}
            </div>
          )}
          {isCameraEnabled && !error && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="px-4 py-1.5 bg-blue-600/80 backdrop-blur-md rounded-full border border-white/20 flex items-center gap-2"
            >
              <span className="text-white font-bold tracking-[0.2em] text-[10px] uppercase">Tracking Horizon v4.0</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ARScanner;
