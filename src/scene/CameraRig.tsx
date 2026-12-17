import { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useTerraviaStore } from '../state/useTerraviaStore';
import { evaluateCinematicCamera, INSPECTION_LANDMARKS } from '../world/scenesConfig';
import { resolveCameraPosition } from '../world/terrainMath';

export function CameraRig() {
  const mode = useTerraviaStore((s) => s.mode);
  const scrollProgress = useTerraviaStore((s) => s.scrollProgress);
  const activeLandmarkId = useTerraviaStore((s) => s.activeLandmarkId);
  const reducedMotion = useTerraviaStore((s) => s.reducedMotion);
  const resetToken = useTerraviaStore((s) => s.resetToken);
  const setFpsEstimate = useTerraviaStore((s) => s.setFpsEstimate);

  const { camera, gl, scene } = useThree();
  const orbitRef = useRef<OrbitControlsImpl>(null);
  const sceneTriStats = useRef({ triangles: 0, meshCount: 0, lastUpdate: -5000 });

  const lookAtVec = useRef(new THREE.Vector3(2, 7.6, -2));
  const targetGoalPos = useRef(new THREE.Vector3(-70, 32, 62));
  const targetGoalLook = useRef(new THREE.Vector3(2, 7.6, -2));
  const transitionFrames = useRef(0);

  // Free-flight / walk velocity & yaw-pitch state
  const keysPressed = useRef<Set<string>>(new Set());
  const yawPitch = useRef({ yaw: -1.1, pitch: -0.14 });
  const dragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const fpsCounter = useRef({ frames: 0, elapsed: 0 });

  // Handle keyboard navigation (WASD / Arrows / Q / E)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      keysPressed.current.add(k);
      if (k === 'r') {
        useTerraviaStore.getState().resetView();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressed.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Pointer drag look for Drone & Walk modes
  useEffect(() => {
    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      const currentMode = useTerraviaStore.getState().mode;
      if (currentMode !== 'drone' && currentMode !== 'walk') return;
      dragging.current = true;
      lastPointer.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging.current) return;
      const dx = e.clientX - lastPointer.current.x;
      const dy = e.clientY - lastPointer.current.y;
      lastPointer.current = { x: e.clientX, y: e.clientY };
      yawPitch.current.yaw -= dx * 0.0042;
      yawPitch.current.pitch = THREE.MathUtils.clamp(
        yawPitch.current.pitch - dy * 0.0038,
        -1.2,
        1.1
      );
    };
    const onPointerUp = () => {
      dragging.current = false;
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [gl.domElement]);

  // Smooth transition trigger whenever mode, landmark, or reset changes
  useEffect(() => {
    if (mode === 'inspect') {
      const lm = INSPECTION_LANDMARKS.find((l) => l.id === activeLandmarkId) ?? INSPECTION_LANDMARKS[0];
      targetGoalPos.current.set(...lm.cameraPos);
      targetGoalLook.current.set(...lm.target);
      transitionFrames.current = reducedMotion ? 1 : 45;
    } else if (mode === 'daynight') {
      targetGoalPos.current.set(-34, 17.5, 30);
      targetGoalLook.current.set(6, 8.5, 2);
      transitionFrames.current = reducedMotion ? 1 : 45;
    } else if (mode === 'environment') {
      targetGoalPos.current.set(44, 28, 42);
      targetGoalLook.current.set(8, 8.0, 10);
      transitionFrames.current = reducedMotion ? 1 : 45;
    } else if (mode === 'walk') {
      // Spawn cleanly on Sunset Terrace looking across Tasting Pavilion portal & vineyards
      const spawn = resolveCameraPosition({ x: -8.5, y: 9.43, z: -2.0 }, 'walk');
      camera.position.set(spawn.x, spawn.y, spawn.z);
      yawPitch.current = { yaw: -Math.PI * 0.5, pitch: -0.02 };
      transitionFrames.current = 0;
    } else if (mode === 'drone') {
      // Initialize yaw/pitch from current camera forward direction
      const fwd = new THREE.Vector3();
      camera.getWorldDirection(fwd);
      yawPitch.current.yaw = Math.atan2(-fwd.x, -fwd.z);
      yawPitch.current.pitch = Math.asin(THREE.MathUtils.clamp(fwd.y, -0.9, 0.9));
      transitionFrames.current = 0;
    } else if (mode === 'cinematic') {
      transitionFrames.current = reducedMotion ? 1 : 25;
    }
  }, [mode, activeLandmarkId, resetToken, camera, reducedMotion]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    // FPS tracking
    fpsCounter.current.frames++;
    fpsCounter.current.elapsed += rawDelta;
    if (fpsCounter.current.elapsed >= 0.8) {
      const fps = Math.round(fpsCounter.current.frames / fpsCounter.current.elapsed);
      setFpsEstimate(fps);
      fpsCounter.current.frames = 0;
      fpsCounter.current.elapsed = 0;
    }

    if (mode === 'cinematic') {
      const sample = evaluateCinematicCamera(scrollProgress);
      targetGoalPos.current.set(...sample.position);
      targetGoalLook.current.set(...sample.target);
      const smooth = reducedMotion ? 1.0 : 1 - Math.exp(-9.5 * dt);
      camera.position.lerp(targetGoalPos.current, smooth);
      lookAtVec.current.lerp(targetGoalLook.current, smooth);
      camera.lookAt(lookAtVec.current);
    } else if (mode === 'drone' || mode === 'walk') {
      const mobile = useTerraviaStore.getState().mobileInput;
      if (mobile.yawDelta !== 0 || mobile.pitchDelta !== 0) {
        yawPitch.current.yaw -= mobile.yawDelta * dt * 1.8;
        yawPitch.current.pitch = THREE.MathUtils.clamp(
          yawPitch.current.pitch - mobile.pitchDelta * dt * 1.4,
          -1.2,
          1.1
        );
      }

      const euler = new THREE.Euler(yawPitch.current.pitch, yawPitch.current.yaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(euler);

      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      if (mode === 'walk') {
        forward.y = 0;
        forward.normalize();
      }
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      right.y = 0;
      right.normalize();

      const keys = keysPressed.current;
      let moveF = 0;
      let moveR = 0;
      let moveU = 0;
      if (keys.has('w') || keys.has('arrowup')) moveF += 1;
      if (keys.has('s') || keys.has('arrowdown')) moveF -= 1;
      if (keys.has('d') || keys.has('arrowright')) moveR += 1;
      if (keys.has('a') || keys.has('arrowleft')) moveR -= 1;
      if (keys.has('e') || keys.has(' ')) moveU += 1;
      if (keys.has('q') || keys.has('c')) moveU -= 1;

      moveF += mobile.moveZ;
      moveR += mobile.moveX;
      moveU += mobile.vertical;

      const boost = keys.has('shift') ? 1.85 : 1.0;
      const speed = (mode === 'drone' ? 18.0 : 5.2) * boost;

      const nextPos = camera.position.clone();
      nextPos.addScaledVector(forward, moveF * speed * dt);
      nextPos.addScaledVector(right, moveR * speed * dt);
      if (mode === 'drone') {
        nextPos.y += moveU * speed * 0.75 * dt;
      }

      const resolved = resolveCameraPosition(nextPos, mode);
      camera.position.set(resolved.x, resolved.y, resolved.z);
    } else if (orbitRef.current) {
      if (transitionFrames.current > 0) {
        const smooth = reducedMotion ? 1.0 : 1 - Math.exp(-6.5 * dt);
        camera.position.lerp(targetGoalPos.current, smooth);
        orbitRef.current.target.lerp(targetGoalLook.current, smooth);
        transitionFrames.current--;
      }
      // Prevent orbit camera from dipping under terrain
      const resolved = resolveCameraPosition(camera.position, 'drone');
      if (resolved.collided) {
        camera.position.set(resolved.x, resolved.y, resolved.z);
      }
      orbitRef.current.update();
    }

    // Compute active scene geometry triangle count periodically (handles EffectComposer passes cleanly)
    const nowMs = performance.now();
    if (nowMs - sceneTriStats.current.lastUpdate > 1000) {
      let tris = 0;
      let meshes = 0;
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh && obj.visible) {
          const m = obj as THREE.Mesh;
          const idxCount = m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position?.count ?? 0;
          const baseTris = Math.floor(idxCount / 3);
          const instCount = (m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1;
          tris += baseTris * instCount;
          meshes++;
        }
      });
      sceneTriStats.current = { triangles: tris, meshCount: meshes, lastUpdate: nowMs };
    }

    // Expose live telemetry for automated diagnostics & QA verification
    const win = window as unknown as Record<string, unknown>;
    win.__TERRAVIA_TELEMETRY__ = {
      mode,
      scrollProgress,
      cameraPos: [
        Math.round(camera.position.x * 100) / 100,
        Math.round(camera.position.y * 100) / 100,
        Math.round(camera.position.z * 100) / 100,
      ],
      drawCalls: Math.max(gl.info.render.calls, sceneTriStats.current.meshCount),
      triangles: Math.max(gl.info.render.triangles, sceneTriStats.current.triangles),
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
    };
  });

  const orbitEnabled = mode === 'inspect' || mode === 'daynight' || mode === 'environment';

  return orbitEnabled ? (
    <OrbitControls
      ref={orbitRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      minDistance={3.5}
      maxDistance={92}
      maxPolarAngle={Math.PI * 0.485}
      minPolarAngle={0.08}
    />
  ) : null;
}
