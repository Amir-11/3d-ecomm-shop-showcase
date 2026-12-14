import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import tshirtModel from "@/assets/models/aero-tshirt.glb.asset.json";
import { FABRICS, type TShirtBuild } from "@/lib/tshirt-config";

export type TShirtView = "front" | "back" | "side";
const VIEWS: Record<TShirtView, [number, number, number]> = {
  front: [0, 0.15, 6.2], back: [0, 0.15, -6.2], side: [6.2, 0.15, 0],
};

function Shirt({ build }: { build: TShirtBuild }) {
  const gltf = useGLTF(tshirtModel.url);
  const { gl } = useThree();
  const object = useMemo(() => {
    const scene = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(scene);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const scale = 2.7 / Math.max(size.y, size.x);
    scene.position.copy(center.multiplyScalar(-scale));
    scene.scale.setScalar(scale);
    scene.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      child.castShadow = true;
      child.receiveShadow = true;
      child.material = Array.isArray(child.material)
        ? child.material.map((material) => material.clone()) : child.material.clone();
    });
    return scene;
  }, [gltf]);
  useEffect(() => {
    object.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
        if (material instanceof THREE.MeshStandardMaterial) {
          material.color.set(build.color);
          material.metalness = 0;
          material.roughness = FABRICS[build.fabric].roughness;
          material.envMapIntensity = 0.8;
        }
      }
    });
  }, [object, build.color, build.fabric]);
  useEffect(() => () => {
    object.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      for (const material of Array.isArray(child.material) ? child.material : [child.material]) material.dispose();
    });
  }, [object]);
  useFrame(() => gl.domElement.closest("[data-testid=viewport]")?.setAttribute("data-scene-ready", "true"));
  return <primitive object={object} dispose={null} />;
}

function CameraRig({ view }: { view: TShirtView }) {
  const { camera } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const target = useRef<THREE.Vector3 | null>(null);
  useEffect(() => { target.current = new THREE.Vector3(...VIEWS[view]); }, [view]);
  useFrame((_, delta) => {
    if (target.current) {
      camera.position.lerp(target.current, 1 - Math.exp(-8 * Math.min(delta, 0.05)));
      if (camera.position.distanceTo(target.current) < 0.015) target.current = null;
    }
    controls.current?.update();
  });
  return <OrbitControls ref={controls} makeDefault enablePan={false} enableZoom={false} enableDamping onStart={() => { target.current = null; }} />;
}

export default function TShirtScene({ build, view }: { build: TShirtBuild; view: TShirtView }) {
  return <Canvas shadows dpr={[1, 2]} camera={{ position: VIEWS.front, fov: 35 }} gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }} onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}>
    <ambientLight intensity={0.65} />
    <directionalLight position={[3, 5, 5]} intensity={2.4} castShadow shadow-mapSize={[1024, 1024]} />
    <Environment resolution={128}>
      <Lightformer position={[0, 4, 3]} scale={[6, 6, 1]} intensity={2} />
      <Lightformer position={[-4, 0, 2]} rotation-y={Math.PI / 2} scale={[5, 7, 1]} intensity={1.5} />
      <Lightformer position={[4, 1, -2]} rotation-y={-Math.PI / 2} scale={[4, 6, 1]} intensity={1.2} />
    </Environment>
    <Suspense fallback={null}><Shirt build={build} /></Suspense>
    <ContactShadows position={[0, -1.65, 0]} scale={7} opacity={0.35} blur={2.5} far={3} />
    <CameraRig view={view} />
  </Canvas>;
}