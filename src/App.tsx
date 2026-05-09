import React, { useState } from 'react';
import ARScanner from './components/ar/ARScanner';
import ExperienceScene from './components/ar/ExperienceScene';
import { useARStore } from './store/useARStore';
import { motion, AnimatePresence } from 'motion/react';
import { LayoutDashboard, Target, Wand2, BarChart3, Database, ChevronRight, Settings, Upload, Layers, Zap, FileType } from 'lucide-react';
import { useEffect } from 'react';

import SceneEditor from './components/admin/SceneEditor';
import { generateARExperience } from './services/geminiService';

const Dashboard: React.FC = () => {
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [assets, setAssets] = useState<{ title: string; size: string; url: string }[]>([]);
  const { setActiveExperience, addSceneObject } = useARStore();

  const fetchAssets = async () => {
    try {
      const res = await fetch("/api/assets");
      const data = await res.json();
      setAssets(data);
    } catch (err) {
      console.error("Error fetching assets:", err);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const [uploadProgress, setUploadProgress] = useState(0);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadProgress(0);
    const formData = new FormData();
    formData.append("asset", file);

    const xhr = new XMLHttpRequest();
    
    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable) {
        const percent = Math.round((e.loaded / e.total) * 100);
        setUploadProgress(percent);
      }
    });

    xhr.onload = () => {
      setUploading(false);
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          fetchAssets();
          console.log("Uploaded:", data);
          alert(`Éxito: ${file.name} cargado.`);
        } catch (e) {
          alert("Error al procesar respuesta del servidor.");
        }
      } else {
        try {
          const errorData = JSON.parse(xhr.responseText);
          alert(`Error al cargar: ${errorData.error || 'Rechazo del servidor. Máx 70MB.'}`);
        } catch (e) {
          alert(`Error ${xhr.status}: Fallo en la carga.`);
        }
      }
    };

    xhr.onerror = () => {
      setUploading(false);
      alert("Error de red durante la carga.");
    };

    xhr.open("POST", "/api/upload");
    xhr.send(formData);
  };

  const [directUrl, setDirectUrl] = useState("");
  const handleAddDirectUrl = () => {
    if (!directUrl) return;
    const isModel = directUrl.toLowerCase().includes('.glb') || directUrl.toLowerCase().includes('.gltf');
    if (isModel) {
      addSceneObject({
        id: Math.random().toString(36).substr(2, 9),
        name: "Modelo Remoto",
        type: 'model',
        assetUrl: directUrl,
        position: [0, 1, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1]
      });
      setDirectUrl("");
      alert("Modelo vinculado exitosamente.");
    } else {
      alert("La URL debe terminar en .glb o .gltf para ser reconocida como modelo 3D.");
    }
  };

  const handleGenerate = async () => {
    if (!prompt) return;
    setGenerating(true);
    try {
      const data = await generateARExperience(prompt);
      setActiveExperience(data);
    } catch (err) {
      console.error(err);
    } finally {
      setGenerating(false);
    }
  };

  const handleAddTestModel = () => {
    addSceneObject({
      id: "meshy-bus-test",
      name: "Autobús Crimson Ornate",
      type: "model",
      assetUrl: "/uploads/Meshy_Bus.glb",
      position: [0, 1, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1]
    });
    alert("Cargando Autobús en la escena...");
  };

  return (
    <div className="flex flex-col gap-8 p-10 h-full overflow-y-auto custom-scrollbar">
      <header className="flex items-center justify-between border-b border-white/5 pb-6">
        <div>
          <h2 className="text-sm font-bold text-white tracking-[0.2em] uppercase">Panel de Control AR</h2>
          <p className="text-[10px] text-slate-500 font-mono mt-1">SISTEMA v4.0.2 • NÚCLEO DE IA ACTIVO</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={handleAddTestModel}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-[10px] font-bold uppercase tracking-widest hover:bg-emerald-600/20 transition-all"
          >
            <FileType size={14} />
            Probar Modelo 3D
          </button>
          <label className={`flex items-center gap-2 px-4 py-2 bg-blue-600/10 border border-blue-500/30 rounded-xl text-blue-400 text-[10px] font-bold uppercase tracking-widest cursor-pointer hover:bg-blue-600/20 transition-all ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
            <Upload size={14} />
            {uploading ? `Subiendo ${uploadProgress}%` : 'Cargar Asset'}
            <input type="file" className="hidden" onChange={handleFileUpload} accept=".glb,.gltf,.mp4,.mov,.png,.jpg" />
          </label>
          <button className="p-2.5 bg-white/5 rounded-xl border border-white/10 text-slate-400 hover:text-white transition-all">
            <Settings size={18} />
          </button>
        </div>
      </header>

      {/* Grid de Analíticas Rápidas */}
      <div className="grid grid-cols-2 gap-5">
        <div className="stat-card">
          <div className="flex justify-between items-center mb-1">
            <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Escaneos Totales</span>
            <span className="text-[10px] text-blue-400 font-mono">+12%</span>
          </div>
          <div className="text-3xl font-mono font-light text-white">4,821</div>
        </div>
        <div className="stat-card">
          <div className="flex justify-between items-center mb-1">
            <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Targets Activos</span>
            <Target className="text-blue-500/40" size={12} />
          </div>
          <div className="text-3xl font-mono font-light text-white">12</div>
        </div>
      </div>

      {/* Generador de IA */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-black/40 border border-white/10 p-8 rounded-[24px] relative overflow-hidden group">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-8 h-8 bg-blue-600/20 rounded-lg flex items-center justify-center border border-blue-500/30">
                <Wand2 className="text-blue-400" size={16} />
              </div>
              <h3 className="text-[11px] font-bold text-white uppercase tracking-[0.2em]">Generador IA</h3>
            </div>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describa el elemento AR que desea generar..."
              className="w-full bg-white/5 border border-white/5 rounded-2xl p-5 text-slate-300 text-sm focus:outline-none focus:border-blue-500/50 transition-all min-h-[100px] mb-4 placeholder:text-slate-600"
            />
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-3 transition-all active:scale-[0.98] disabled:opacity-50 text-xs tracking-widest uppercase"
            >
              {generating ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Generar Escena'}
            </button>
          </div>
        </div>

        <div className="bg-emerald-600/5 border border-emerald-500/10 p-8 rounded-[24px] relative overflow-hidden group">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-8 h-8 bg-emerald-600/20 rounded-lg flex items-center justify-center border border-emerald-500/30">
                <Zap className="text-emerald-400" size={16} />
              </div>
              <h3 className="text-[11px] font-bold text-white uppercase tracking-[0.2em]">Vincular URL Directa</h3>
            </div>
            <p className="text-[10px] text-slate-500 mb-4 uppercase tracking-wider">Usa modelos de Meshy, Sketchfab o GitHub pegando el link directo al .glb</p>
            <input
              type="text"
              value={directUrl}
              onChange={(e) => setDirectUrl(e.target.value)}
              placeholder="https://ejemplo.com/modelo.glb"
              className="w-full bg-white/5 border border-white/5 rounded-2xl p-4 text-slate-300 text-xs focus:outline-none focus:border-emerald-500/50 transition-all mb-4 placeholder:text-slate-600"
            />
            <button
              onClick={handleAddDirectUrl}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-3 transition-all active:scale-[0.98] text-xs tracking-widest uppercase"
            >
              Vincular Modelo
            </button>
          </div>
        </div>
      </div>

      {/* Biblioteca de Assets */}
      <div className="flex flex-col gap-4">
        <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.3em] mb-2 px-1">Biblioteca de Marcadores</h3>
        <div className="grid grid-cols-2 gap-4">
          {assets.length > 0 ? (
            assets.map((asset, i) => (
              <div 
                key={i} 
                className="group p-4 bg-white/5 border border-white/5 rounded-2xl hover:border-blue-500/30 transition-all cursor-pointer relative"
                onClick={() => {
                  const isModel = asset.title.toLowerCase().endsWith('.glb') || asset.title.toLowerCase().endsWith('.gltf');
                  if (isModel) {
                    addSceneObject({
                      id: Math.random().toString(36).substr(2, 9),
                      name: asset.title,
                      type: 'model',
                      assetUrl: asset.url,
                      position: [0, 1, 0],
                      rotation: [0, 0, 0],
                      scale: [1, 1, 1]
                    });
                    alert(`${asset.title} ha sido integrado en la escena AR.`);
                  } else {
                    alert(`El archivo ${asset.title} está en tu biblioteca. Úsalo como textura o asset en el editor.`);
                  }
                }}
              >
                <div className="w-full aspect-video bg-black/60 rounded-xl mb-3 flex items-center justify-center relative overflow-hidden">
                  <Database className="text-white/10 group-hover:text-blue-500/30 transition-colors" size={24} />
                  {(asset.title.toLowerCase().endsWith('.glb') || asset.title.toLowerCase().endsWith('.gltf')) && <Zap className="absolute top-2 right-2 text-blue-400 opacity-50" size={12} />}
                  {asset.title.endsWith('.mp4') && <FileType className="absolute top-2 right-2 text-white/20" size={12} />}
                  
                  <div className="absolute inset-0 bg-blue-600/80 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                    <span className="text-[10px] font-bold text-white uppercase tracking-widest">Integrar en Escena</span>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-slate-400 block truncate uppercase tracking-widest">{asset.title}</span>
                <span className="text-[9px] font-mono text-slate-600 block mt-1 uppercase tracking-tighter">{asset.size}</span>
              </div>
            ))
          ) : (
            <div className="col-span-2 p-8 border border-dashed border-white/5 rounded-2xl flex flex-col items-center justify-center gap-2 opacity-40">
              <Database size={24} />
              <p className="text-[10px] uppercase tracking-[0.2em]">Biblioteca Vacía</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [view, setView] = useState<'ar' | 'dashboard' | 'editor'>('ar');

  return (
    <div className="relative w-screen h-screen bg-[#05070A] text-slate-200 overflow-hidden font-sans select-none">
      {/* Header Estilo Apple/Vision Pro */}
      <header className="absolute top-0 left-0 w-full h-16 border-b border-white/5 flex items-center justify-between px-8 bg-black/20 backdrop-blur-md z-[60]">
        <div className="flex items-center gap-4">
          <div className="w-9 h-9 bg-gradient-to-tr from-blue-700 to-blue-500 rounded-lg flex items-center justify-center border border-white/20 shadow-lg shadow-blue-500/20">
            <span className="font-black text-lg italic text-white">C</span>
          </div>
          <div>
            <h1 className="text-xs font-bold tracking-[0.2em] uppercase text-white font-display">Gobierno de Campeche</h1>
            <p className="text-[9px] text-slate-500 uppercase tracking-tighter font-medium underline decoration-blue-500/30">Horizonte AR & IA Engine</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-[9px] text-blue-400 font-mono tracking-widest uppercase">Kernel Status: Optimal</span>
            <span className="text-[9px] text-slate-500 font-mono tracking-tighter">GPU Render: 60FPS | 42.1ms</span>
          </div>
          <div className="w-8 h-8 rounded-full border border-white/10 bg-white/5 flex items-center justify-center">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]"></div>
          </div>
        </div>
      </header>

      {/* Navegación Lateral */}
      <nav className="absolute left-0 top-16 bottom-0 w-20 border-r border-white/5 flex flex-col items-center py-10 gap-8 bg-black/40 z-[60]">
        <button
          onClick={() => setView('ar')}
          className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-500 border ${
            view === 'ar'
              ? 'bg-blue-600/20 border-blue-500/30 text-blue-400 shadow-[0_0_20px_rgba(37,99,235,0.2)]'
              : 'border-transparent text-slate-500 hover:bg-white/5 hover:text-white'
          }`}
        >
          <Target size={22} />
        </button>
        <button
          onClick={() => setView('dashboard')}
          className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-500 border ${
            view === 'dashboard'
              ? 'bg-blue-600/20 border-blue-500/30 text-blue-400 shadow-[0_0_20px_rgba(37,99,235,0.2)]'
              : 'border-transparent text-slate-500 hover:bg-white/5 hover:text-white'
          }`}
        >
          <LayoutDashboard size={22} />
        </button>

        <button
          onClick={() => setView('editor')}
          className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-500 border ${
            view === 'editor'
              ? 'bg-blue-600/20 border-blue-500/30 text-blue-400 shadow-[0_0_20px_rgba(37,99,235,0.2)]'
              : 'border-transparent text-slate-500 hover:bg-white/5 hover:text-white'
          }`}
        >
          <Layers size={22} />
        </button>
        
        <div className="mt-auto mb-4 w-12 h-12 rounded-xl hover:bg-white/5 flex items-center justify-center border border-transparent text-slate-500 cursor-pointer transition-all">
          <Settings size={22} />
        </div>
      </nav>

      {/* Contenido Principal */}
      <main className="absolute inset-0 pl-20 pt-16 flex overflow-hidden">
        {view === 'editor' ? (
          <div className="w-full h-full p-6">
             <SceneEditor />
          </div>
        ) : (
          <section className={`flex-1 relative transition-all duration-700 ${view === 'ar' ? 'opacity-100 scale-100' : 'opacity-30 scale-95 blur-xl pointer-events-none'}`}>
            <div className="w-full h-full p-6">
              <div className="w-full h-full glass-panel overflow-hidden relative border-white/5">
                <ARScanner />
                <ExperienceScene />
              </div>
            </div>
          </section>
        )}

        {/* Dashboard Overlay / Sidebar if view is dashboard */}
        <AnimatePresence>
          {view === 'dashboard' && (
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-[480px] h-full bg-black/40 backdrop-blur-2xl border-l border-white/5 z-50 shadow-2xl"
            >
              <Dashboard />
            </motion.aside>
          )}
        </AnimatePresence>
      </main>

      {/* Footer Tecnológico */}
      <footer className="absolute bottom-0 left-20 right-0 h-10 border-t border-white/5 bg-black/60 px-8 flex items-center justify-between z-[60] backdrop-blur-md">
        <div className="flex items-center gap-6">
          <span className="text-[9px] font-mono text-slate-600 uppercase tracking-[0.2em]">Kernel v.4.0.2-Stable</span>
          <div className="h-3 w-px bg-white/5" />
          <span className="text-[9px] font-mono text-slate-600 uppercase tracking-[0.2em]">Engine: WebXR v2.1</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full shadow-[0_0_5px_rgba(59,130,246,0.8)]"></div>
            <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest">Mainframe Activo: Campeche-C1</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
