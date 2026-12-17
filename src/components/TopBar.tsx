import {
  Compass,
  Eye,
  Footprints,
  Leaf,
  Maximize2,
  Minimize2,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  SunMoon,
  Wind,
} from 'lucide-react';
import { useEffect } from 'react';
import { useTerraviaStore } from '../state/useTerraviaStore';
import type { ExplorationMode, QualityTier } from '../types/terravia';

const MODE_OPTIONS: Array<{ id: ExplorationMode; label: string; icon: typeof Compass }> = [
  { id: 'cinematic', label: 'Cinematic', icon: Sparkles },
  { id: 'drone', label: 'Drone', icon: Wind },
  { id: 'walk', label: 'Walk', icon: Footprints },
  { id: 'inspect', label: 'Inspect', icon: Compass },
  { id: 'daynight', label: 'Day / Night', icon: SunMoon },
  { id: 'environment', label: 'Environment', icon: Leaf },
];

const QUALITY_TIERS: QualityTier[] = ['low', 'medium', 'high', 'ultra'];

export function TopBar() {
  const mode = useTerraviaStore((s) => s.mode);
  const qualityTier = useTerraviaStore((s) => s.qualityTier);
  const fpsEstimate = useTerraviaStore((s) => s.fpsEstimate);
  const engineeringOpen = useTerraviaStore((s) => s.engineeringOpen);
  const reducedMotion = useTerraviaStore((s) => s.reducedMotion);
  const isFullscreen = useTerraviaStore((s) => s.isFullscreen);

  const setMode = useTerraviaStore((s) => s.setMode);
  const setQualityTier = useTerraviaStore((s) => s.setQualityTier);
  const setEngineeringOpen = useTerraviaStore((s) => s.setEngineeringOpen);
  const setReducedMotion = useTerraviaStore((s) => s.setReducedMotion);
  const setFullscreen = useTerraviaStore((s) => s.setFullscreen);
  const resetView = useTerraviaStore((s) => s.resetView);

  useEffect(() => {
    const onFsChange = () => {
      setFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [setFullscreen]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in restricted browsers
    }
  };

  return (
    <header className="terravia-topbar" role="banner">
      <div className="terravia-brand">
        <span className="terravia-wordmark">TERRAVIA</span>
        <span className="terravia-badge">Nashik · Conceptual Study</span>
      </div>

      <nav className="terravia-mode-nav" aria-label="Exploration Modes">
        {MODE_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = mode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMode(opt.id)}
              className={`terravia-mode-btn ${active ? 'is-active' : ''}`}
              aria-pressed={active}
            >
              <Icon size={14} strokeWidth={1.75} />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="terravia-actions">
        <button
          type="button"
          onClick={() => setEngineeringOpen(!engineeringOpen)}
          className={`terravia-pill-btn ${engineeringOpen ? 'is-active' : ''}`}
          aria-expanded={engineeringOpen}
        >
          <SlidersHorizontal size={14} />
          <span>Engineering</span>
        </button>

        <label className="terravia-quality-wrap" title="Graphics quality preset">
          <span className="sr-only">Graphics Quality</span>
          <select
            aria-label="Graphics Quality"
            value={qualityTier}
            onChange={(e) => setQualityTier(e.target.value as QualityTier)}
            className="terravia-select"
          >
            {QUALITY_TIERS.map((tier) => (
              <option key={tier} value={tier}>
                {tier.charAt(0).toUpperCase() + tier.slice(1)}
              </option>
            ))}
          </select>
          <span className="terravia-fps" aria-label="Estimated FPS">
            {fpsEstimate} fps
          </span>
        </label>

        <button
          type="button"
          onClick={() => setReducedMotion(!reducedMotion)}
          className={`terravia-icon-btn ${reducedMotion ? 'is-active' : ''}`}
          title={reducedMotion ? 'Reduced motion enabled' : 'Enable reduced motion'}
          aria-label="Toggle reduced motion"
          aria-pressed={reducedMotion}
        >
          <Eye size={15} />
        </button>

        <button
          type="button"
          onClick={resetView}
          className="terravia-icon-btn"
          title="Reset camera and view (R)"
          aria-label="Reset camera view"
        >
          <RotateCcw size={15} />
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          className="terravia-icon-btn"
          title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        >
          {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
        </button>
      </div>
    </header>
  );
}
