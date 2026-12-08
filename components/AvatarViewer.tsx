"use client";

import React, { useRef, useState, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  useGLTF,
  OrbitControls,
  Environment,
  ContactShadows,
  Html,
} from "@react-three/drei";
import * as THREE from "three";

interface ModelProps {
  url: string;
  isTalking: boolean;
  scale?: number;
  position?: [number, number, number];
}

const Model = ({
  url,
  isTalking,
  scale = 2,
  position = [0, -3, 0],
}: ModelProps) => {
  const { scene } = useGLTF(url);
  const modelRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (modelRef.current) {
      const time = state.clock.getElapsedTime();
      modelRef.current.position.y = position[1] + Math.sin(time * 2) * 0.03;

      if (isTalking) {
        modelRef.current.rotation.y = Math.sin(time * 8) * 0.15;
      } else {
        modelRef.current.rotation.y = Math.sin(time * 1) * 0.05;
      }
    }
  });

  return (
    <primitive
      object={scene}
      ref={modelRef}
      scale={scale}
      position={position}
    />
  );
};

const Loader = () => (
  <Html center>
    <div className="text-[#00ff41] font-mono text-[10px] bg-black/80 px-2 py-1 rounded border border-[#00ff41] animate-pulse">
      LOADING...
    </div>
  </Html>
);

interface AvatarViewerProps {
  url: string;
  isTalking: boolean;
  theme: "hacker" | "sakura";
}

function AvatarCanvas({ url, isTalking, theme }: AvatarViewerProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) return null;

  return (
    <div className="w-full h-full cursor-grab active:cursor-grabbing">
      <Canvas
        camera={{ position: [0, 0, 7], fov: 25 }}
        className="w-full h-full block"
        gl={{ preserveDrawingBuffer: true, alpha: true }}
      >
        {theme === "sakura" ? (
          <>
            <ambientLight intensity={0.8} />
            <spotLight position={[5, 5, 5]} intensity={0.6} color="#ffc1e3" />
            <Environment preset="sunset" />
          </>
        ) : (
          <>
            <ambientLight intensity={0.6} />
            <pointLight
              position={[2, 2, 2]}
              intensity={2}
              color="#00ff41"
              distance={5}
            />
            <spotLight position={[-2, 5, 2]} intensity={1} color="#008f11" />
          </>
        )}

        <Suspense fallback={<Loader />}>
          <ErrorBoundary onError={() => setHasError(true)}>
            <Model
              url={url}
              isTalking={isTalking}
              scale={theme === "sakura" ? 2.3 : 2.2}
              position={[0, -3.2, 0]}
            />
          </ErrorBoundary>
        </Suspense>

        <ContactShadows
          opacity={0.4}
          scale={5}
          blur={2}
          far={4}
          color="#000000"
        />

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          minPolarAngle={Math.PI / 2.2}
          maxPolarAngle={Math.PI / 1.9}
        />
      </Canvas>
    </div>
  );
}

export default function AvatarViewer(props: AvatarViewerProps) {
  return <AvatarCanvas key={props.url} {...props} />;
}

interface ErrorBoundaryProps {
  onError: () => void;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}
