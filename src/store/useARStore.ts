import { create } from 'zustand';

export type SceneObject = {
  id: string;
  name: string;
  type: 'model' | 'video' | 'label' | 'particle';
  assetUrl?: string;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  events?: {
    onClick?: 'animate' | 'link' | 'none';
    linkUrl?: string;
  };
  animation?: {
    type: 'rotate' | 'bounce' | 'pulse' | 'none';
    speed: number;
  };
};

export type ARExperience = {
  id: string;
  type: 'model3d' | 'video' | 'infographic' | 'timeline';
  assetUrl?: string;
  animations?: string[];
  particles?: boolean;
  narrative?: string;
  dynamicStats?: { label: string; value: string | number }[];
  sceneObjects?: SceneObject[];
};

interface ARState {
  isScanning: boolean;
  isCameraEnabled: boolean;
  activeExperience: ARExperience | null;
  targetId: string | null;
  sceneObjects: SceneObject[];
  selectedObjectId: string | null;
  transformMode: 'translate' | 'rotate' | 'scale';
  setScanning: (status: boolean) => void;
  setCameraEnabled: (enabled: boolean) => void;
  setActiveExperience: (exp: ARExperience | null) => void;
  setTargetId: (id: string | null) => void;
  setSceneObjects: (objs: SceneObject[]) => void;
  addSceneObject: (obj: SceneObject) => void;
  updateSceneObject: (id: string, updates: Partial<SceneObject>) => void;
  removeSceneObject: (id: string) => void;
  setSelectedObjectId: (id: string | null) => void;
  setTransformMode: (mode: 'translate' | 'rotate' | 'scale') => void;
  reset: () => void;
}

export const useARStore = create<ARState>((set) => ({
  isScanning: false,
  isCameraEnabled: false,
  activeExperience: null,
  targetId: null,
  sceneObjects: [],
  selectedObjectId: null,
  transformMode: 'translate',
  setScanning: (status) => set({ isScanning: status }),
  setCameraEnabled: (enabled) => set({ isCameraEnabled: enabled }),
  setActiveExperience: (exp) => set({ activeExperience: exp }),
  setTargetId: (id) => set({ targetId: id }),
  setSceneObjects: (objs) => set({ sceneObjects: objs }),
  addSceneObject: (obj) => set((state) => ({ sceneObjects: [...state.sceneObjects, obj] })),
  updateSceneObject: (id, updates) => set((state) => ({
    sceneObjects: state.sceneObjects.map((obj) => obj.id === id ? { ...obj, ...updates } : obj)
  })),
  removeSceneObject: (id) => set((state) => ({
    sceneObjects: state.sceneObjects.filter((obj) => obj.id !== id)
  })),
  setSelectedObjectId: (id) => set({ selectedObjectId: id }),
  setTransformMode: (mode) => set({ transformMode: mode }),
  reset: () => set({ activeExperience: null, targetId: null, isScanning: false, sceneObjects: [], selectedObjectId: null, transformMode: 'translate' }),
}));
