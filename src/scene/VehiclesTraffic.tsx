import { useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useTerraviaStore } from '../state/useTerraviaStore';
import {
  getTerrainHeight,
  SEDAN_ROAD_POINTS,
  SHUTTLE_LOOP_POINTS,
} from '../world/terrainMath';
import { computeNashikSolarPosition } from '../world/solarGeometry';

interface VehicleRig {
  root: THREE.Object3D;
  steerFL: THREE.Object3D | null;
  steerFR: THREE.Object3D | null;
  wheels: THREE.Object3D[];
}

function bindVehicleRig(obj: THREE.Object3D): VehicleRig {
  const steerFL = obj.getObjectByName('Steer_FL') ?? null;
  const steerFR = obj.getObjectByName('Steer_FR') ?? null;
  const wheels: THREE.Object3D[] = [];
  for (const name of ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR']) {
    const w = obj.getObjectByName(name);
    if (w) wheels.push(w);
  }
  return { root: obj, steerFL, steerFR, wheels };
}

function updateVehicleAlongSpline(
  rig: VehicleRig,
  curve: THREE.CatmullRomCurve3,
  progress: number,
  distanceMoved: number,
  wheelRadius: number,
  wheelbase: number,
  wheelSpinState: { angle: number }
) {
  const u = ((progress % 1) + 1) % 1;
  const uAhead = (u + 0.008) % 1;
  const uBehind = (u - 0.008 + 1) % 1;

  const p = curve.getPointAt(u);
  const pF = curve.getPointAt(uAhead);
  const pB = curve.getPointAt(uBehind);

  // Snap vehicle cleanly to terrain/road surface height (+0.04m road thickness)
  p.y = getTerrainHeight(p.x, p.z) + 0.04;
  pF.y = getTerrainHeight(pF.x, pF.z) + 0.04;
  pB.y = getTerrainHeight(pB.x, pB.z) + 0.04;

  const tangent = new THREE.Vector3().subVectors(pF, pB).normalize();
  const t1 = new THREE.Vector3().subVectors(pF, p).setY(0).normalize();
  const t0 = new THREE.Vector3().subVectors(p, pB).setY(0).normalize();

  // Signed horizontal curvature for realistic front-wheel steering angle
  const crossY = t0.x * t1.z - t0.z * t1.x;
  const segLen = Math.max(0.5, pF.distanceTo(pB) * 0.5);
  const curvature = crossY / segLen;
  const steerAngle = THREE.MathUtils.clamp(Math.atan(wheelbase * curvature * 1.4), -0.44, 0.44);

  rig.root.position.copy(p);
  const lookTarget = new THREE.Vector3().addVectors(p, tangent);
  rig.root.up.set(0, 1, 0);
  rig.root.lookAt(lookTarget);

  if (rig.steerFL) rig.steerFL.rotation.y = -steerAngle;
  if (rig.steerFR) rig.steerFR.rotation.y = -steerAngle;

  // Exact wheel spin: deltaTheta = distance / wheelRadius
  wheelSpinState.angle += distanceMoved / wheelRadius;
  for (const w of rig.wheels) {
    w.rotation.x = wheelSpinState.angle;
  }
}

export function VehiclesTraffic() {
  const timeOfDay = useTerraviaStore((s) => s.timeOfDay);
  const season = useTerraviaStore((s) => s.season);
  const reducedMotion = useTerraviaStore((s) => s.reducedMotion);

  const solar = useMemo(() => computeNashikSolarPosition(timeOfDay, season), [timeOfDay, season]);
  const headlightsActive = solar.nightFactor > 0.25 || solar.goldenFactor > 0.55;

  const sedanGltf = useGLTF('/assets/models/estate_sedan.glb');
  const shuttleGltf = useGLTF('/assets/models/vineyard_shuttle.glb');

  const sedanClone = useMemo(() => sedanGltf.scene.clone(true), [sedanGltf.scene]);
  const shuttle1Clone = useMemo(() => shuttleGltf.scene.clone(true), [shuttleGltf.scene]);
  const shuttle2Clone = useMemo(() => shuttleGltf.scene.clone(true), [shuttleGltf.scene]);

  const sedanRig = useMemo(() => bindVehicleRig(sedanClone), [sedanClone]);
  const shuttle1Rig = useMemo(() => bindVehicleRig(shuttle1Clone), [shuttle1Clone]);
  const shuttle2Rig = useMemo(() => bindVehicleRig(shuttle2Clone), [shuttle2Clone]);

  const { sedanCurve, sedanLen, shuttleCurve, shuttleLen } = useMemo(() => {
    const sPts = SEDAN_ROAD_POINTS.map((p) => new THREE.Vector3(p.x, getTerrainHeight(p.x, p.z) + 0.04, p.z));
    const sedanCurve = new THREE.CatmullRomCurve3(sPts, true, 'catmullrom', 0.45);
    const lPts = SHUTTLE_LOOP_POINTS.map((p) => new THREE.Vector3(p.x, getTerrainHeight(p.x, p.z) + 0.04, p.z));
    const shuttleCurve = new THREE.CatmullRomCurve3(lPts, true, 'catmullrom', 0.45);
    return {
      sedanCurve,
      sedanLen: sedanCurve.getLength(),
      shuttleCurve,
      shuttleLen: shuttleCurve.getLength(),
    };
  }, []);

  const progressRef = useRef({ sedan: 0.14, shuttle1: 0.08, shuttle2: 0.58 });
  const spinRef = useRef({ sedan: { angle: 0 }, s1: { angle: 0 }, s2: { angle: 0 } });
  const sedanLightRef = useRef<THREE.PointLight>(null);

  useFrame((_, delta) => {
    const dt = reducedMotion ? 0 : Math.min(delta, 0.05);
    // Estate sedan cruises smoothly at ~7.2 m/s (~26 km/h)
    const sedanSpeed = 7.2;
    const sedanDist = sedanSpeed * dt;
    progressRef.current.sedan = (progressRef.current.sedan + sedanDist / sedanLen) % 1;

    // Electric vineyard shuttles glide gently at ~3.8 m/s (~13.5 km/h)
    const shuttleSpeed = 3.8;
    const shuttleDist = shuttleSpeed * dt;
    progressRef.current.shuttle1 = (progressRef.current.shuttle1 + shuttleDist / shuttleLen) % 1;
    progressRef.current.shuttle2 = (progressRef.current.shuttle2 + shuttleDist / shuttleLen) % 1;

    updateVehicleAlongSpline(
      sedanRig,
      sedanCurve,
      progressRef.current.sedan,
      sedanDist,
      0.34,
      2.86,
      spinRef.current.sedan
    );
    updateVehicleAlongSpline(
      shuttle1Rig,
      shuttleCurve,
      progressRef.current.shuttle1,
      shuttleDist,
      0.25,
      1.92,
      spinRef.current.s1
    );
    updateVehicleAlongSpline(
      shuttle2Rig,
      shuttleCurve,
      progressRef.current.shuttle2,
      shuttleDist,
      0.25,
      1.92,
      spinRef.current.s2
    );

    if (sedanLightRef.current) {
      const fwd = new THREE.Vector3(0, 0.55, 3.4).applyQuaternion(sedanRig.root.quaternion);
      sedanLightRef.current.position.copy(sedanRig.root.position).add(fwd);
    }
  });

  return (
    <group name="EstateVehicles">
      <primitive object={sedanClone} castShadow receiveShadow />
      <primitive object={shuttle1Clone} castShadow receiveShadow />
      <primitive object={shuttle2Clone} castShadow receiveShadow />

      {headlightsActive && (
        <pointLight
          ref={sedanLightRef}
          color="#fff1cf"
          intensity={solar.nightFactor * 7.5 + 1.5}
          distance={16}
          decay={2}
        />
      )}
    </group>
  );
}
