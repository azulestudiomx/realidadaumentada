import React, { Suspense, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, TransformControls, useGLTF, Environment, Grid, Html, Center } from '@react-three/drei';
import { useARStore, SceneObject } from '../../store/useARStore';
import { Trash2, Move, RotateCw, Maximize, Play, Clock, Save, Plus, LayoutDashboard, X, Box, Type, Video, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Simple Error Boundary for Three.js Components
class ModelErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: any) {
    console.error("3D Model Preview Error:", error);
  }
  render() {
    if (this.state.hasError) {
      return (
        <mesh>
          <boxGeometry args={[0.5, 0.5, 0.5]} />
          <meshStandardMaterial color="#ef4444" wireframe />
        </mesh>
      );
    }
    return this.props.children;
  }
}

const ModelPreview = ({ url }: { url: string }) => {
  const { scene } = useGLTF(url, 'https://www.gstatic.com/draco/versioned/decoders/1.5.5/');
  return (
    <Center>
      <primitive object={scene} />
    </Center>
  );
};

const EditableObject = ({ obj }: { obj: SceneObject }) => {
  const { selectedObjectId, setSelectedObjectId, updateSceneObject, transformMode } = useARStore();
  const isSelected = selectedObjectId === obj.id;
  const transformRef = useRef<any>(null);
  const groupRef = useRef<any>(null);

  useFrame((state) => {
    if (!groupRef.current || isSelected) return;

    const time = state.clock.getElapsedTime();
    const speed = obj.animation?.speed || 1;

    if (obj.animation?.type === 'rotate') {
      groupRef.current.rotation.y += 0.01 * speed;
    } else if (obj.animation?.type === 'bounce') {
      groupRef.current.position.y = obj.position[1] + Math.sin(time * 2 * speed) * 0.2;
    } else if (obj.animation?.type === 'pulse') {
      const s = 1 + Math.sin(time * 3 * speed) * 0.05;
      groupRef.current.scale.set(obj.scale[0] * s, obj.scale[1] * s, obj.scale[2] * s);
    }
  });

  const handleTransformChange = () => {
    if (transformRef.current?.object) {
      const { position, rotation, scale } = transformRef.current.object;
      updateSceneObject(obj.id, {
        position: [position.x, position.y, position.z],
        rotation: [rotation.x, rotation.y, rotation.z],
        scale: [scale.x, scale.y, scale.z],
      });
    }
  };

  const handlePointerDown = (e: any) => {
    e.stopPropagation();
    setSelectedObjectId(obj.id);

    if (obj.events?.onClick === 'link' && obj.events?.linkUrl) {
      window.open(obj.events.linkUrl, '_blank');
    }
  };

  return (
    <group
      ref={groupRef}
      position={obj.position}
      rotation={obj.rotation}
      scale={obj.scale}
      onPointerDown={handlePointerDown}
    >
      <ModelErrorBoundary>
        <Suspense fallback={<mesh><boxGeometry args={[0.5, 0.5, 0.5]} /><meshStandardMaterial color="#3b82f6" wireframe /></mesh>}>
          {obj.assetUrl && obj.type === 'model' ? (
            <ModelPreview url={obj.assetUrl} />
          ) : (
            <mesh>
              <boxGeometry args={[1, 1, 1]} />
              <meshStandardMaterial color={isSelected ? "#3b82f6" : "#444"} wireframe={!isSelected} transparent opacity={isSelected ? 0.3 : 0.1} />
            </mesh>
          )}
        </Suspense>
      </ModelErrorBoundary>
      
      {isSelected && (
        <TransformControls
          ref={transformRef}
          mode={transformMode as any}
          onMouseUp={handleTransformChange}
        />
      )}
      
      <Html position={[0, 1.2, 0]} center>
        <div className="px-2 py-1 bg-black/80 border border-white/20 rounded text-[8px] text-white uppercase font-mono whitespace-nowrap select-none pointer-events-none">
          {obj.name}
        </div>
      </Html>
    </group>
  );
};

const AddObjectModal = ({ isOpen, onClose, onAdd }: { isOpen: boolean, onClose: () => void, onAdd: (data: any) => void }) => {
  const [formData, setFormData] = useState({
    name: '',
    type: 'model' as SceneObject['type'],
    assetUrl: ''
  });

  if (!isOpen) return null;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm"
    >
      <motion.div 
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        className="w-full max-w-md bg-[#0D1117] border border-white/10 rounded-[32px] overflow-hidden shadow-2xl shadow-blue-500/10"
      >
        <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/5">
          <h3 className="text-sm font-bold text-white uppercase tracking-[0.2em]">Nuevo Elemento de Escena</h3>
          <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full text-slate-500 transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="p-8 space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] text-slate-500 uppercase font-bold tracking-widest block">Nombre</label>
            <input 
              type="text" 
              placeholder="Ej: Drone de Inspección"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-all"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] text-slate-500 uppercase font-bold tracking-widest block">Tipo de Elemento</label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { id: 'model', label: 'Modelo 3D', icon: Box },
                { id: 'label', label: 'Etiqueta', icon: Type },
                { id: 'video', label: 'Video AR', icon: Video },
                { id: 'particle', label: 'Partículas', icon: Sparkles },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setFormData({ ...formData, type: t.id as SceneObject['type'] })}
                  className={`flex items-center gap-3 p-4 rounded-xl border transition-all ${
                    formData.type === t.id 
                      ? 'bg-blue-600 border-blue-400 text-white' 
                      : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
                  }`}
                >
                  <t.icon size={16} />
                  <span className="text-[10px] font-bold uppercase tracking-wider">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {formData.type === 'model' && (
            <div className="space-y-2">
              <label className="text-[10px] text-slate-500 uppercase font-bold tracking-widest block">URL del Asset (Opcional .glb / .gltf)</label>
              <input 
                type="text" 
                placeholder="https://ejemplo.com/modelo.glb"
                value={formData.assetUrl}
                onChange={(e) => setFormData({ ...formData, assetUrl: e.target.value })}
                className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-all font-mono"
              />
            </div>
          )}

          <button
            onClick={() => {
              if (!formData.name) return;
              onAdd(formData);
              onClose();
              setFormData({ name: '', type: 'model', assetUrl: '' });
            }}
            disabled={!formData.name}
            className="w-full py-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-[10px] font-bold uppercase tracking-[0.2em] rounded-2xl transition-all shadow-xl shadow-blue-500/20 active:scale-[0.98]"
          >
            Añadir a la Escena
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

const SceneEditor: React.FC = () => {
  const { 
    sceneObjects, 
    addSceneObject, 
    selectedObjectId, 
    setSelectedObjectId, 
    updateSceneObject, 
    removeSceneObject,
    transformMode,
    setTransformMode
  } = useARStore();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const selectedObject = sceneObjects.find(o => o.id === selectedObjectId);

  const handleAddItem = (data: { name: string, type: SceneObject['type'], assetUrl: string }) => {
    const newObj: SceneObject = {
      id: Math.random().toString(36).substr(2, 9),
      name: data.name,
      type: data.type,
      assetUrl: data.assetUrl || undefined,
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    };
    addSceneObject(newObj);
    setSelectedObjectId(newObj.id);
  };

  return (
    <div className="flex h-full w-full bg-[#05070A] overflow-hidden rounded-[32px] border border-white/5">
      {/* Sidebar: Outliner & Properties */}
      <aside className="w-64 border-r border-white/5 flex flex-col bg-black/20">
        <div className="p-4 border-b border-white/5 bg-white/5">
          <h3 className="text-[10px] font-bold text-white uppercase tracking-[0.2em] mb-4">Jerarquía de Escena</h3>
          <div className="space-y-1 max-h-[250px] overflow-y-auto custom-scrollbar">
            {sceneObjects.map(obj => (
              <div
                key={obj.id}
                onClick={() => setSelectedObjectId(obj.id)}
                className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors group ${
                  selectedObjectId === obj.id ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30' : 'text-slate-400 hover:bg-white/5'
                }`}
              >
                <span className="text-[10px] font-mono truncate">{obj.name}</span>
                <button 
                  onClick={(e) => { e.stopPropagation(); removeSceneObject(obj.id); }}
                  className="opacity-0 group-hover:opacity-100 hover:text-red-400 p-1 transition-opacity"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="w-full mt-4 py-3 bg-white/5 border border-white/5 rounded-xl text-[10px] text-slate-400 uppercase tracking-widest hover:bg-white/10 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            <Plus size={14} /> Agregar Elemento
          </button>
        </div>

        <div className="p-5 flex-1 overflow-y-auto custom-scrollbar">
          <h3 className="text-[10px] font-bold text-white uppercase tracking-[0.2em] mb-4">Propiedades</h3>
          {selectedObject ? (
            <div className="space-y-5">
              <div>
                <label className="text-[8px] text-slate-500 uppercase font-bold tracking-widest block mb-1.5">Nombre</label>
                <input 
                  type="text" 
                  value={selectedObject.name}
                  onChange={(e) => updateSceneObject(selectedObject.id, { name: e.target.value })}
                  className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-blue-500/50"
                />
              </div>
              
              {/* Position */}
              <div className="space-y-1.5">
                 <label className="text-[8px] text-slate-500 uppercase font-bold tracking-widest block">Posición</label>
                 <div className="flex gap-2">
                    {['X', 'Y', 'Z'].map((axis, i) => (
                      <div key={axis} className="flex-1">
                        <input 
                          type="number" 
                          step="0.1"
                          value={selectedObject.position[i].toFixed(2)}
                          onChange={(e) => {
                            const newPos = [...selectedObject.position] as [number, number, number];
                            newPos[i] = parseFloat(e.target.value);
                            updateSceneObject(selectedObject.id, { position: newPos });
                          }}
                          className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-[10px] text-white text-center font-mono focus:outline-none focus:border-blue-500/50"
                        />
                      </div>
                    ))}
                 </div>
              </div>

              {/* Rotation */}
              <div className="space-y-1.5">
                 <label className="text-[8px] text-slate-500 uppercase font-bold tracking-widest block">Rotación</label>
                 <div className="flex gap-2">
                    {['X', 'Y', 'Z'].map((axis, i) => (
                      <div key={axis} className="flex-1">
                        <input 
                          type="number" 
                          step="0.1"
                          value={selectedObject.rotation[i].toFixed(2)}
                          onChange={(e) => {
                            const newRot = [...selectedObject.rotation] as [number, number, number];
                            newRot[i] = parseFloat(e.target.value);
                            updateSceneObject(selectedObject.id, { rotation: newRot });
                          }}
                          className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-[10px] text-white text-center font-mono focus:outline-none focus:border-blue-500/50"
                        />
                      </div>
                    ))}
                 </div>
              </div>

              {/* Scale */}
              <div className="space-y-1.5">
                 <label className="text-[8px] text-slate-500 uppercase font-bold tracking-widest block">Escala</label>
                 <div className="flex gap-2">
                    {['X', 'Y', 'Z'].map((axis, i) => (
                      <div key={axis} className="flex-1">
                        <input 
                          type="number" 
                          step="0.1"
                          value={selectedObject.scale[i].toFixed(2)}
                          onChange={(e) => {
                            const newScale = [...selectedObject.scale] as [number, number, number];
                            newScale[i] = parseFloat(e.target.value);
                            updateSceneObject(selectedObject.id, { scale: newScale });
                          }}
                          className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-[10px] text-white text-center font-mono focus:outline-none focus:border-blue-500/50"
                        />
                      </div>
                    ))}
                 </div>
              </div>

              {/* Interacciones */}
              <div className="space-y-3 pt-4 border-t border-white/5">
                 <label className="text-[8px] text-slate-500 uppercase font-bold tracking-widest block">Interacciones</label>
                 <div className="space-y-3">
                    <select 
                      value={selectedObject.events?.onClick || 'none'}
                      onChange={(e) => updateSceneObject(selectedObject.id, { 
                        events: { ...selectedObject.events, onClick: e.target.value as any } 
                      })}
                      className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-[10px] text-white focus:outline-none"
                    >
                      <option value="none">Sin Acción</option>
                      <option value="animate">Animar al Tocar</option>
                      <option value="link">Abrir Enlace</option>
                    </select>
                    
                    {selectedObject.events?.onClick === 'link' && (
                      <input 
                        type="text" 
                        placeholder="https://..."
                        value={selectedObject.events?.linkUrl || ''}
                        onChange={(e) => updateSceneObject(selectedObject.id, { 
                          events: { ...selectedObject.events, linkUrl: e.target.value } 
                        })}
                        className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-[10px] text-white focus:outline-none focus:border-blue-500/50 transition-all font-mono"
                      />
                    )}
                 </div>
              </div>

              {/* Animación Base */}
              <div className="space-y-3 pt-4 border-t border-white/5">
                 <label className="text-[8px] text-slate-500 uppercase font-bold tracking-widest block">Animación Continua</label>
                 <div className="space-y-3">
                    <select 
                      value={selectedObject.animation?.type || 'none'}
                      onChange={(e) => updateSceneObject(selectedObject.id, { 
                        animation: { ...selectedObject.animation, type: e.target.value as any, speed: selectedObject.animation?.speed || 1 } 
                      })}
                      className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-[10px] text-white focus:outline-none"
                    >
                      <option value="none">Estático</option>
                      <option value="rotate">Rotación Continua</option>
                      <option value="bounce">Rebote</option>
                      <option value="pulse">Pulso (Escala)</option>
                    </select>
                    
                    {selectedObject.animation?.type !== 'none' && (
                      <div className="space-y-1">
                        <label className="text-[8px] text-slate-600 uppercase block">Velocidad</label>
                        <input 
                          type="range" 
                          min="0.1" 
                          max="5" 
                          step="0.1"
                          value={selectedObject.animation?.speed || 1}
                          onChange={(e) => updateSceneObject(selectedObject.id, { 
                            animation: { ...selectedObject.animation, type: selectedObject.animation?.type || 'none', speed: parseFloat(e.target.value) } 
                          })}
                          className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-blue-500"
                        />
                      </div>
                    )}
                 </div>
              </div>

            </div>
          ) : (
             <div className="flex flex-col items-center justify-center p-10 border border-dashed border-white/5 rounded-2xl opacity-30 text-center">
                <LayoutDashboard size={24} className="mb-2" />
                <p className="text-[10px] uppercase tracking-widest">Selecciona un objeto para editar propiedades</p>
             </div>
          )}
        </div>
      </aside>

      {/* Main: Viewport & Timeline */}
      <div className="flex-1 flex flex-col">
        {/* Viewport */}
        <div className="flex-1 relative bg-[#0a0a0c]">
          <Canvas shadows dpr={[1, 2]} camera={{ position: [5, 5, 5], fov: 45 }}>
            <Suspense fallback={null}>
              <ambientLight intensity={0.5} />
              <pointLight position={[10, 10, 10]} intensity={1.5} />
              <Environment preset="city" />
              <Grid 
                renderOrder={-1} 
                position={[0, -0.01, 0]} 
                infiniteGrid 
                cellSize={0.5} 
                sectionSize={2.5} 
                sectionColor="#3b82f6" 
                sectionThickness={1.5} 
                fadeDistance={25}
              />
              
              {sceneObjects.map(obj => (
                <EditableObject key={obj.id} obj={obj} />
              ))}

              <OrbitControls makeDefault />
            </Suspense>
          </Canvas>

          {/* Viewport Overlay Controls */}
          <div className="absolute top-6 right-6 flex flex-col gap-3">
            {[
              { mode: 'translate', icon: Move },
              { mode: 'rotate', icon: RotateCw },
              { mode: 'scale', icon: Maximize },
            ].map((tool) => (
              <button
                key={tool.mode}
                onClick={() => setTransformMode(tool.mode as any)}
                className={`p-3.5 rounded-xl border transition-all backdrop-blur-md shadow-2xl ${
                  transformMode === tool.mode 
                    ? 'bg-blue-600 border-blue-400 text-white shadow-blue-500/20' 
                    : 'bg-black/60 border-white/10 text-white hover:text-blue-400'
                }`}
              >
                <tool.icon size={20} />
              </button>
            ))}
          </div>

          <div className="absolute top-6 left-6 flex gap-3">
             <div className="px-5 py-2.5 bg-blue-600/90 text-white rounded-xl flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] backdrop-blur-md border border-white/20 shadow-2xl">
                <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                Editor de Horizonte Activo
             </div>
          </div>
        </div>

        {/* Timeline */}
        <div className="h-56 border-t border-white/5 bg-black/40 p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/5 rounded-lg border border-white/5">
                  <Clock className="text-blue-400" size={16} />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-white uppercase tracking-[0.2em] block">Línea de Tiempo Cinematográfica</span>
                  <span className="text-[9px] font-mono text-slate-500 uppercase">FPS: 60 | DURACIÓN: 10s</span>
                </div>
              </div>
            </div>
            <div className="flex gap-3">
                <button className="px-6 py-2.5 bg-white/5 border border-white/10 rounded-xl text-[10px] text-white font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-white/10 transition-all active:scale-95">
                  <Plus size={14} /> Keyframe
                </button>
                <button className="px-6 py-2.5 bg-blue-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-blue-500 transition-all active:scale-95 shadow-lg shadow-blue-500/20">
                  <Save size={14} /> Guardar Cambios
                </button>
            </div>
          </div>
          
          {/* Tracks */}
          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3">
            {sceneObjects.map(obj => (
              <div key={obj.id} className="flex items-center gap-6 group">
                <div className={`w-32 text-[9px] font-mono truncate uppercase tracking-tighter ${selectedObjectId === obj.id ? 'text-blue-400 font-bold' : 'text-slate-500'}`}>
                  {obj.name}
                </div>
                <div className="flex-1 h-3 bg-white/5 rounded-full relative overflow-hidden group-hover:bg-white/10 transition-colors">
                  <div className="absolute left-[20%] top-1/2 -translate-y-1/2 h-3 w-3 bg-blue-500 rounded-lg cursor-pointer hover:scale-125 transition-transform shadow-lg shadow-blue-500/50" />
                  <div className="absolute left-[60%] top-1/2 -translate-y-1/2 h-3 w-3 bg-blue-500 rounded-lg cursor-pointer hover:scale-125 transition-transform shadow-lg shadow-blue-500/50" />
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-transparent w-[30%] left-[20%] opacity-30" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <AddObjectModal 
            isOpen={isModalOpen} 
            onClose={() => setIsModalOpen(false)} 
            onAdd={handleAddItem}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default SceneEditor;
