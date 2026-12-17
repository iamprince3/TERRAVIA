import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useTerraviaStore } from '../state/useTerraviaStore';
import { evaluateCinematicCamera, SCENE_CHAPTERS } from '../world/scenesConfig';

gsap.registerPlugin(ScrollTrigger);

/**
 * Deterministic Lenis + GSAP ScrollTrigger choreography binding the 11 architectural
 * scroll chapters cleanly and reversibly to the 3D camera spline.
 */
export function ScrollChoreography() {
  const mode = useTerraviaStore((s) => s.mode);
  const reducedMotion = useTerraviaStore((s) => s.reducedMotion);
  const jumpRequest = useTerraviaStore((s) => s.jumpRequest);
  const setScrollProgress = useTerraviaStore((s) => s.setScrollProgress);
  const clearJumpRequest = useTerraviaStore((s) => s.clearJumpRequest);

  const trackRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (mode !== 'cinematic' || !trackRef.current) {
      return;
    }

    const lenis = new Lenis({
      lerp: reducedMotion ? 1 : 0.085,
      smoothWheel: !reducedMotion,
      syncTouch: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    const trigger = ScrollTrigger.create({
      trigger: trackRef.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        const p = Math.max(0, Math.min(1, self.progress));
        const sample = evaluateCinematicCamera(p);
        setScrollProgress(p, sample.sceneIndex, sample.timeOfDay);
      },
    });

    // Restore scroll position when returning to cinematic mode
    const savedProgress = useTerraviaStore.getState().scrollProgress;
    if (savedProgress > 0.001) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({ top: savedProgress * maxScroll, behavior: 'auto' });
      ScrollTrigger.refresh();
    }

    return () => {
      trigger.kill();
      gsap.ticker.remove(tickerFn);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [mode, reducedMotion, setScrollProgress]);

  // Execute programmatic jumps from chapter navigation or Reset button
  useEffect(() => {
    if (!jumpRequest || mode !== 'cinematic') return;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const targetY = jumpRequest.progress * maxScroll;

    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { immediate: reducedMotion || jumpRequest.progress === 0 });
    } else {
      window.scrollTo({ top: targetY, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
    const sample = evaluateCinematicCamera(jumpRequest.progress);
    setScrollProgress(jumpRequest.progress, sample.sceneIndex, sample.timeOfDay);
    clearJumpRequest();
  }, [jumpRequest, mode, reducedMotion, clearJumpRequest, setScrollProgress]);

  if (mode !== 'cinematic') return null;

  return (
    <div id="terravia-scroll-track" ref={trackRef} className="terravia-scroll-track" aria-hidden="true">
      {SCENE_CHAPTERS.map((ch) => (
        <section
          key={ch.code}
          data-scene-code={ch.code}
          className="terravia-scroll-chapter"
        />
      ))}
    </div>
  );
}
