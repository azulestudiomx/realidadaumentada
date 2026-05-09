import React, { useRef, useMemo, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Float, MeshDistortMaterial, PerspectiveCamera, Stars, Text, Trail, PresentationControls, useGLTF, useAnimations, Center } from '@react-three/drei';
import * as THREE from 'three';
import { useARStore, SceneObject } from '../../store/useARStore';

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
    console.error("3D Model Loading Error:", error);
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

const CampecheLogo3D = () => {
  const meshRef = useRef<THREE.Group>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.005;
      meshRef.current.position.y = Math.sin(state.clock.elapsedTime) * 0.1;
    }
  });

  return (
    <group ref={meshRef}>
      <Float speed={2} rotationIntensity={1} floatIntensity={2}>
        <mesh>
          <torusKnotGeometry args={[1, 0.3, 128, 32]} />
          <MeshDistortMaterial
            color="#2563eb"
            speed={2}
            distort={0.4}
            radius={1}
            metalness={0.9}
            roughness={0.1}
          />
        </mesh>
      </Float>
      
      {/* Texto de Bienvenida Institucional */}
      <Text
        position={[0, -2, 0]}
        fontSize={0.3}
        color="white"
        font="https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfMZhrib2Bg-4.ttf"
        letterSpacing={0.2}
      >
        CAMPECHE AR ENGINE
      </Text>
      <Text
        position={[0, -2.5, 0]}
        fontSize={0.15}
        color="#3b82f6"
        fillOpacity={0.6}
        font="https://fonts.gstatic.com/s/jetbrainsmono/v18/t6nu430jx3GCKj3-T_u7qN4.ttf"
      >
        SISTEMA DE VISUALIZACIÓN ACTIVO
      </Text>
    </group>
  );
};

const ARSceneObject = ({ obj }: { obj: SceneObject }) => {
  const groupRef = useRef<THREE.Group>(null);
  
  useFrame((state) => {
    if (!groupRef.current) return;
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

  const handleClick = (e: any) => {
    e.stopPropagation();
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
      onPointerDown={handleClick}
    >
      {obj.type === 'model' && (
        <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
          {obj.assetUrl ? (
            <ModelErrorBoundary>
              <Suspense fallback={
                <mesh>
                  <sphereGeometry args={[0.2, 16, 16]} />
                  <meshStandardMaterial color="#3b82f6" transparent opacity={0.3} wireframe />
                </mesh>
              }>
                <ModelLoader url={obj.assetUrl} />
              </Suspense>
            </ModelErrorBoundary>
          ) : (
            <mesh>
              <boxGeometry args={[1, 1, 1]} />
              <meshStandardMaterial color="#3b82f6" metalness={0.8} roughness={0.2} />
            </mesh>
          )}
        </Float>
      )}
      {obj.type === 'label' && (
        <Text
          fontSize={0.2}
          color="white"
          font="https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfMZhrib2Bg-4.ttf"
        >
          {obj.name}
        </Text>
      )}
    </group>
  );
};

const SceneObjects = () => {
  const { sceneObjects } = useARStore();
  
  return (
    <>
      {sceneObjects.map((obj) => (
        <ARSceneObject key={obj.id} obj={obj} />
      ))}
    </>
  );
};

const ModelLoader = ({ url }: { url: string }) => {
  const { scene, animations } = useGLTF(url, 'https://www.gstatic.com/draco/versioned/decoders/1.5.5/');
  const { ref, actions, names } = useAnimations(animations, scene);

  React.useEffect(() => {
    if (names.length > 0) {
      actions[names[0]]?.play();
    }
  }, [actions, names]);

  return (
    <Center>
      <primitive ref={ref} object={scene} />
    </Center>
  );
};

const ExperienceScene: React.FC = () => {
  const { activeExperience } = useARStore();

  return (
    <div className="absolute inset-0 z-10 pointer-events-none">
      <Canvas shadows gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}>
        <PerspectiveCamera makeDefault position={[0, 2, 10]} fov={35} />
        <ambientLight intensity={0.7} />
        <spotLight position={[10, 15, 10]} angle={0.3} penumbra={1} intensity={1.5} castShadow />
        <directionalLight position={[-10, 10, 5]} intensity={1} color="#ffffff" shadow-mapSize={[1024, 1024]} />
        <pointLight position={[0, -5, 5]} intensity={0.5} color="#004A99" />

        <PresentationControls
          global
          snap
          rotation={[0, 0.3, 0]}
          polar={[-Math.PI / 3, Math.PI / 3]}
          azimuth={[-Math.PI / 1.4, Math.PI / 1.4]}
        >
          <CampecheLogo3D />
          <SceneObjects />
          
          {/* Partículas de Datos */}
          <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        </PresentationControls>

        <Environment preset="city" />
      </Canvas>
    </div>
  );
};

export default ExperienceScene;
