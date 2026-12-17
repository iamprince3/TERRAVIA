import { useMemo, useRef } from 'react';
import { Environment, Lightformer, Stars } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useTerraviaStore, QUALITY_PRESETS } from '../state/useTerraviaStore';
import { computeNashikSolarPosition } from '../world/solarGeometry';

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDirection;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDirection = normalize(worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uGoldenFactor;
  uniform float uNightFactor;
  uniform float uMonsoonFactor;
  varying vec3 vWorldDirection;

  void main() {
    vec3 dir = normalize(vWorldDirection);
    float up = clamp(dir.y, -0.2, 1.0);
    float sunDot = max(0.0, dot(dir, normalize(uSunDir)));

    // Crisp daytime palette
    vec3 dayZenith = mix(vec3(0.20, 0.44, 0.72), vec3(0.32, 0.39, 0.48), uMonsoonFactor);
    vec3 dayHorizon = mix(vec3(0.76, 0.84, 0.90), vec3(0.66, 0.71, 0.74), uMonsoonFactor);

    // Golden-hour amber-rose horizon & indigo zenith
    vec3 goldZenith = vec3(0.20, 0.25, 0.42);
    vec3 goldHorizon = vec3(0.95, 0.56, 0.28);

    // Nocturnal indigo sky
    vec3 nightZenith = vec3(0.02, 0.035, 0.08);
    vec3 nightHorizon = vec3(0.08, 0.10, 0.16);

    vec3 zenith = mix(dayZenith, goldZenith, uGoldenFactor);
    zenith = mix(zenith, nightZenith, uNightFactor);

    vec3 horizon = mix(dayHorizon, goldHorizon, uGoldenFactor);
    horizon = mix(horizon, nightHorizon, uNightFactor);

    float hMix = pow(clamp(1.0 - max(up, 0.0), 0.0, 1.0), 2.3);
    vec3 sky = mix(zenith, horizon, hMix);

    // Solar Mie halo & crisp solar disk above horizon
    float halo = pow(sunDot, 10.0) * (0.28 + 0.55 * uGoldenFactor) * (1.0 - uNightFactor);
    float disk = smoothstep(0.9992, 0.9997, sunDot) * (1.0 - uNightFactor) * (1.0 - 0.65 * uMonsoonFactor);
    vec3 sunTint = mix(vec3(1.0, 0.96, 0.88), vec3(1.0, 0.62, 0.24), uGoldenFactor);
    sky += sunTint * (halo + disk * 2.2);

    // Subtle Sahyadri atmospheric mist band at horizon
    float mist = smoothstep(0.14, -0.04, dir.y) * (0.14 + 0.18 * uMonsoonFactor);
    sky = mix(sky, horizon * 0.95, mist);

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function AtmosphereAndLighting() {
  const timeOfDay = useTerraviaStore((s) => s.timeOfDay);
  const season = useTerraviaStore((s) => s.season);
  const qualityTier = useTerraviaStore((s) => s.qualityTier);
  const preset = QUALITY_PRESETS[qualityTier];

  const solar = useMemo(() => computeNashikSolarPosition(timeOfDay, season), [timeOfDay, season]);
  const monsoonFactor = season === 'monsoon' ? 1.0 : 0.0;

  const skyUniforms = useMemo(
    () => ({
      uSunDir: { value: new THREE.Vector3(...solar.direction) },
      uGoldenFactor: { value: solar.goldenFactor },
      uNightFactor: { value: solar.nightFactor },
      uMonsoonFactor: { value: monsoonFactor },
    }),
    []
  );

  const fogRef = useRef<THREE.FogExp2>(null);
  const sunLightRef = useRef<THREE.DirectionalLight>(null);

  useFrame(() => {
    skyUniforms.uSunDir.value.set(...solar.direction);
    skyUniforms.uGoldenFactor.value = solar.goldenFactor;
    skyUniforms.uNightFactor.value = solar.nightFactor;
    skyUniforms.uMonsoonFactor.value = monsoonFactor;

    if (fogRef.current) {
      const dayFog = new THREE.Color(season === 'monsoon' ? '#9ba7ae' : '#c6d5de');
      const goldFog = new THREE.Color('#d89364');
      const nightFog = new THREE.Color('#131926');
      dayFog.lerp(goldFog, solar.goldenFactor);
      dayFog.lerp(nightFog, solar.nightFactor);
      fogRef.current.color.copy(dayFog);
      fogRef.current.density = 0.0024 + solar.goldenFactor * 0.0008 + monsoonFactor * 0.0014;
    }
  });

  // Quantize PMREM environment refresh to half-hour increments for rock-solid FPS
  const envBucket = `${season}-${Math.round(timeOfDay * 2)}`;
  const sunPos: [number, number, number] = [
    solar.direction[0] * 110 + 6,
    Math.max(6, solar.direction[1] * 110),
    solar.direction[2] * 110 + 4,
  ];
  const sunColorHex = useMemo(
    () => new THREE.Color(solar.sunColor[0], solar.sunColor[1], solar.sunColor[2]),
    [solar.sunColor]
  );

  // Moonlight fill when sun sets
  const moonIntensity = solar.nightFactor * 0.55;
  const envIntensity = THREE.MathUtils.lerp(0.95, 0.28, solar.nightFactor) * (season === 'monsoon' ? 0.78 : 1.0);

  return (
    <>
      <fogExp2 ref={fogRef} attach="fog" args={['#c6d5de', 0.0026]} />

      {/* Custom Rayleigh/Mie procedural sky sphere */}
      <mesh scale={[480, 480, 480]} frustumCulled={false}>
        <sphereGeometry args={[1, 32, 20]} />
        <shaderMaterial
          vertexShader={SKY_VERTEX_SHADER}
          fragmentShader={SKY_FRAGMENT_SHADER}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {solar.nightFactor > 0.25 && (
        <Stars radius={280} depth={50} count={qualityTier === 'low' ? 600 : 1800} factor={3.2} saturation={0.2} fade />
      )}

      {/* Procedural HDRI-equivalent Lightformer Environment for physically realistic reflections */}
      <Environment key={envBucket} resolution={256} frames={1} environmentIntensity={envIntensity}>
        <color attach="background" args={[solar.nightFactor > 0.5 ? '#101624' : '#8aaac6']} />
        <Lightformer
          form="rect"
          intensity={solar.nightFactor > 0.5 ? 0.45 : 2.2}
          color={solar.goldenFactor > 0.35 ? '#ffb06c' : '#e6f0fa'}
          scale={[30, 12, 1]}
          position={[solar.direction[0] * 18, Math.max(4, solar.direction[1] * 18), solar.direction[2] * 18]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={solar.nightFactor > 0.5 ? 0.3 : 1.1}
          color="#b7d2e8"
          scale={24}
          position={[0, 22, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        {/* Warm Nashik laterite ground bounce */}
        <Lightformer
          form="rect"
          intensity={0.55}
          color="#7e5b43"
          scale={[36, 36, 1]}
          position={[0, -14, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Primary directional solar key light */}
      <directionalLight
        ref={sunLightRef}
        position={sunPos}
        intensity={solar.sunIntensity}
        color={sunColorHex}
        castShadow
        shadow-mapSize={[preset.shadowMapSize, preset.shadowMapSize]}
        shadow-camera-left={-64}
        shadow-camera-right={64}
        shadow-camera-top={64}
        shadow-camera-bottom={-64}
        shadow-camera-near={10}
        shadow-camera-far={240}
        shadow-bias={-0.00035}
        shadow-normalBias={0.035}
      />

      {/* Cool moonlight key during night mode */}
      {solar.nightFactor > 0.15 && (
        <directionalLight
          position={[-45, 58, 35]}
          intensity={moonIntensity}
          color="#8faee0"
        />
      )}

      {/* Atmospheric hemisphere sky/ground fill */}
      <hemisphereLight
        args={[
          solar.nightFactor > 0.5 ? '#263554' : solar.goldenFactor > 0.35 ? '#f5b887' : '#d6e6f5',
          solar.nightFactor > 0.5 ? '#1b1714' : '#6c533e',
          solar.ambientIntensity,
        ]}
      />
    </>
  );
}
