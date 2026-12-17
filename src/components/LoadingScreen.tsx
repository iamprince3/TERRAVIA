import { useTerraviaStore } from '../state/useTerraviaStore';

export function LoadingScreen() {
  const loadingProgress = useTerraviaStore((s) => s.loadingProgress);
  const sceneReady = useTerraviaStore((s) => s.sceneReady);

  return (
    <div
      className={`terravia-loader ${sceneReady ? 'is-ready' : ''}`}
      role="status"
      aria-live="polite"
      aria-hidden={sceneReady}
    >
      <div className="terravia-loader-inner">
        <div className="terravia-loader-mark" aria-hidden="true">
          <svg viewBox="0 0 64 64" width="44" height="44">
            <path d="M12 50V28a20 20 0 0 1 40 0v22" fill="none" stroke="currentColor" strokeWidth="2.5" />
            <path d="M6 50h52M16 39h32" stroke="#c07c52" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </div>
        <h1 className="terravia-loader-title">TERRAVIA</h1>
        <p className="terravia-loader-sub">
          Architectural &amp; Environmental Visualization · Nashik Reference
        </p>
        <div className="terravia-loader-bar">
          <div className="terravia-loader-fill" style={{ width: `${Math.max(12, loadingProgress)}%` }} />
        </div>
        <span className="terravia-loader-pct">
          {sceneReady ? '100% — Ready' : `Preparing PBR Architecture & Terrain · ${loadingProgress}%`}
        </span>
      </div>
    </div>
  );
}
