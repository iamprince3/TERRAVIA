import { ChevronDown, ChevronUp, Compass, Info, MoveDown, MoveUp } from 'lucide-react';
import { useTerraviaStore } from '../state/useTerraviaStore';
import type { SeasonId } from '../types/terravia';
import { INSPECTION_LANDMARKS, SCENE_CHAPTERS } from '../world/scenesConfig';
import { computeNashikSolarPosition, formatTimeOfDay } from '../world/solarGeometry';

const TIME_PRESETS = [
  { label: 'Dawn', hour: 6.45 },
  { label: 'Midday', hour: 12.25 },
  { label: 'Golden Hour', hour: 17.15 },
  { label: 'Night', hour: 20.4 },
];

const SEASONS: Array<{ id: SeasonId; label: string }> = [
  { id: 'winter_harvest', label: 'Winter Harvest' },
  { id: 'summer_dry', label: 'Dry Summer' },
  { id: 'monsoon', label: 'SW Monsoon' },
];

export function SceneHUD() {
  const mode = useTerraviaStore((s) => s.mode);
  const activeSceneIndex = useTerraviaStore((s) => s.activeSceneIndex);
  const scrollProgress = useTerraviaStore((s) => s.scrollProgress);
  const timeOfDay = useTerraviaStore((s) => s.timeOfDay);
  const season = useTerraviaStore((s) => s.season);
  const envOverlays = useTerraviaStore((s) => s.envOverlays);
  const activeLandmarkId = useTerraviaStore((s) => s.activeLandmarkId);
  const infoExpanded = useTerraviaStore((s) => s.infoExpanded);

  const setTimeOfDay = useTerraviaStore((s) => s.setTimeOfDay);
  const setSeason = useTerraviaStore((s) => s.setSeason);
  const toggleOverlay = useTerraviaStore((s) => s.toggleOverlay);
  const selectLandmark = useTerraviaStore((s) => s.selectLandmark);
  const requestChapterJump = useTerraviaStore((s) => s.requestChapterJump);
  const setInfoExpanded = useTerraviaStore((s) => s.setInfoExpanded);
  const setMobileInput = useTerraviaStore((s) => s.setMobileInput);

  const chapter = SCENE_CHAPTERS[activeSceneIndex] ?? SCENE_CHAPTERS[0];
  const landmark = INSPECTION_LANDMARKS.find((l) => l.id === activeLandmarkId) ?? INSPECTION_LANDMARKS[0];
  const solar = computeNashikSolarPosition(timeOfDay, season);

  const cardKicker =
    mode === 'inspect'
      ? `${landmark.category} · Landmark`
      : mode === 'environment'
        ? `Environmental Mode · ${formatTimeOfDay(timeOfDay)}`
        : mode === 'daynight'
          ? `Solar Study · ${formatTimeOfDay(timeOfDay)}`
          : mode === 'drone'
            ? 'Free Aerial Flight'
            : mode === 'walk'
              ? 'Pedestrian Walkthrough'
              : `Scene ${chapter.code} / 11 · ${formatTimeOfDay(timeOfDay)}`;

  const cardTitle =
    mode === 'inspect'
      ? landmark.label
      : mode === 'environment'
        ? 'Sustainable Systems Overlay'
        : mode === 'daynight'
          ? 'Nashik Diurnal Light Study'
          : mode === 'drone'
            ? 'Drone Exploration'
            : mode === 'walk'
              ? 'Estate Walk Mode'
              : chapter.title;

  const cardSub =
    mode === 'inspect'
      ? landmark.materials.join(' · ')
      : mode === 'environment'
        ? 'Solar exposure, sun-path arc, runoff streams & drip irrigation blocks'
        : mode === 'daynight'
          ? `Solar Alt ${Math.round(solar.altitudeDeg)}° · Az ${Math.round(solar.azimuthDeg)}°`
          : mode === 'drone'
            ? 'Unconstrained estate airspace with terrain & roof collision bounds'
            : mode === 'walk'
              ? '1.68 m eye height · Open portals link terrace, pavilion & courtyard'
              : chapter.subtitle;

  return (
    <div className="terravia-hud" aria-label="Architectural Interface Overlay">
      {/* Right-Edge 11-Scene Chapter Spine in Cinematic Mode */}
      {mode === 'cinematic' && (
        <nav className="terravia-chapter-rail" aria-label="Cinematic Scenes">
          {SCENE_CHAPTERS.map((ch) => {
            const active = ch.index === activeSceneIndex;
            const targetProgress =
              ch.index === 0
                ? 0
                : ch.index === SCENE_CHAPTERS.length - 1
                  ? 1
                  : (ch.scrollStart + ch.scrollEnd) * 0.5;
            return (
              <button
                key={ch.code}
                type="button"
                onClick={() => requestChapterJump(targetProgress)}
                className={`terravia-chapter-dot ${active ? 'is-active' : ''}`}
                title={`Scene ${ch.code}: ${ch.title}`}
                aria-label={`Jump to Scene ${ch.code}: ${ch.title}`}
                aria-current={active ? 'step' : undefined}
              >
                <span className="terravia-chapter-code">{ch.code}</span>
                <span className="terravia-chapter-label">{ch.title}</span>
              </button>
            );
          })}
          <div className="terravia-scroll-pct">{Math.round(scrollProgress * 100)}%</div>
        </nav>
      )}

      {/* Bottom-Left Editorial Architectural Information Card */}
      <aside className="terravia-info-card" aria-label="Architectural Context">
        <div className="terravia-info-header">
          <div>
            <span className="terravia-kicker">{cardKicker}</span>
            <h2 className="terravia-info-title">{cardTitle}</h2>
          </div>
          <button
            type="button"
            className="terravia-collapse-btn"
            onClick={() => setInfoExpanded(!infoExpanded)}
            aria-expanded={infoExpanded}
            aria-label={infoExpanded ? 'Collapse architectural notes' : 'Expand architectural notes'}
          >
            {infoExpanded ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>
        </div>

        {infoExpanded && (
          <div className="terravia-info-body">
            <p className="terravia-info-sub">{cardSub}</p>
            <div className="terravia-note-block">
              <span className="terravia-tag tag-verified">Verified Context</span>
              <p>{mode === 'inspect' ? landmark.verifiedNote : chapter.verifiedContext}</p>
            </div>
            <div className="terravia-note-block">
              <span className="terravia-tag tag-conceptual">Conceptual Model</span>
              <p>{mode === 'inspect' ? landmark.conceptualNote : chapter.conceptualScope}</p>
            </div>
            <p className="terravia-disclaimer">
              <Info size={12} /> Independent architectural visualization · Not an official Sula site.
            </p>
          </div>
        )}
      </aside>

      {/* Bottom-Center Mode-Specific Controls */}
      <div className="terravia-dock">
        {mode === 'cinematic' && (
          <div className="terravia-dock-pill">
            <span>Scroll vertically to glide through Scenes 01–11</span>
            <button
              type="button"
              className="terravia-mini-btn"
              onClick={() =>
                requestChapterJump(
                  activeSceneIndex < SCENE_CHAPTERS.length - 1
                    ? (SCENE_CHAPTERS[activeSceneIndex + 1].scrollStart +
                        SCENE_CHAPTERS[activeSceneIndex + 1].scrollEnd) *
                        0.5
                    : 0
                )
              }
            >
              {activeSceneIndex < SCENE_CHAPTERS.length - 1 ? 'Next Scene' : 'Replay'}
            </button>
          </div>
        )}

        {mode === 'daynight' && (
          <div className="terravia-control-panel">
            <div className="terravia-control-row">
              <span className="terravia-ctrl-label">
                Nashik Solar Time · <strong>{formatTimeOfDay(timeOfDay)}</strong> (Alt {Math.round(solar.altitudeDeg)}°)
              </span>
              <div className="terravia-preset-group">
                {TIME_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    className={`terravia-chip ${Math.abs(timeOfDay - p.hour) < 0.3 ? 'is-active' : ''}`}
                    onClick={() => setTimeOfDay(p.hour)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="range"
              aria-label="Time of day slider"
              min={5.5}
              max={22.5}
              step={0.05}
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
              className="terravia-slider"
            />
            <div className="terravia-preset-group">
              {SEASONS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`terravia-chip ${season === s.id ? 'is-active' : ''}`}
                  onClick={() => setSeason(s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'environment' && (
          <div className="terravia-control-panel">
            <div className="terravia-control-row">
              <span className="terravia-ctrl-label">
                Environmental Overlays · Solar Alt {Math.round(solar.altitudeDeg)}° / Az {Math.round(solar.azimuthDeg)}°
              </span>
            </div>
            <div className="terravia-preset-group">
              <button
                type="button"
                className={`terravia-chip ${envOverlays.solarHeatmap ? 'is-active' : ''}`}
                onClick={() => toggleOverlay('solarHeatmap')}
              >
                Solar Exposure
              </button>
              <button
                type="button"
                className={`terravia-chip ${envOverlays.sunPath ? 'is-active' : ''}`}
                onClick={() => toggleOverlay('sunPath')}
              >
                Sun Path Arc
              </button>
              <button
                type="button"
                className={`terravia-chip ${envOverlays.rainwaterFlow ? 'is-active' : ''}`}
                onClick={() => toggleOverlay('rainwaterFlow')}
              >
                Rainwater Runoff
              </button>
              <button
                type="button"
                className={`terravia-chip ${envOverlays.irrigationZones ? 'is-active' : ''}`}
                onClick={() => toggleOverlay('irrigationZones')}
              >
                Drip Irrigation
              </button>
            </div>
          </div>
        )}

        {mode === 'inspect' && (
          <div className="terravia-control-panel">
            <div className="terravia-preset-group">
              {INSPECTION_LANDMARKS.map((lm) => (
                <button
                  key={lm.id}
                  type="button"
                  className={`terravia-chip ${activeLandmarkId === lm.id ? 'is-active' : ''}`}
                  onClick={() => selectLandmark(lm.id)}
                >
                  <Compass size={12} />
                  <span>{lm.shortLabel}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {(mode === 'drone' || mode === 'walk') && (
          <div className="terravia-control-panel">
            <div className="terravia-control-row">
              <span className="terravia-ctrl-label">
                {mode === 'drone'
                  ? 'Drone Flight: WASD / Arrows move · Q / E altitude · Drag to look · Shift boost'
                  : 'Pedestrian Walk (1.68 m eye height): WASD / Arrows move · Drag to look'}
              </span>
            </div>
            {/* Touch & Mouse Accessible D-Pad for Mobile / Tablets / Quick Stepping */}
            <div className="terravia-touch-pad" aria-label="Movement Controls">
              <button
                type="button"
                className="terravia-pad-btn"
                onPointerDown={() => setMobileInput({ moveZ: 1 })}
                onPointerUp={() => setMobileInput({ moveZ: 0 })}
                onPointerLeave={() => setMobileInput({ moveZ: 0 })}
              >
                Forward
              </button>
              <button
                type="button"
                className="terravia-pad-btn"
                onPointerDown={() => setMobileInput({ moveZ: -1 })}
                onPointerUp={() => setMobileInput({ moveZ: 0 })}
                onPointerLeave={() => setMobileInput({ moveZ: 0 })}
              >
                Back
              </button>
              <button
                type="button"
                className="terravia-pad-btn"
                onPointerDown={() => setMobileInput({ yawDelta: -1 })}
                onPointerUp={() => setMobileInput({ yawDelta: 0 })}
                onPointerLeave={() => setMobileInput({ yawDelta: 0 })}
              >
                Turn L
              </button>
              <button
                type="button"
                className="terravia-pad-btn"
                onPointerDown={() => setMobileInput({ yawDelta: 1 })}
                onPointerUp={() => setMobileInput({ yawDelta: 0 })}
                onPointerLeave={() => setMobileInput({ yawDelta: 0 })}
              >
                Turn R
              </button>
              {mode === 'drone' && (
                <>
                  <button
                    type="button"
                    className="terravia-pad-btn"
                    aria-label="Ascend"
                    onPointerDown={() => setMobileInput({ vertical: 1 })}
                    onPointerUp={() => setMobileInput({ vertical: 0 })}
                    onPointerLeave={() => setMobileInput({ vertical: 0 })}
                  >
                    <MoveUp size={13} />
                  </button>
                  <button
                    type="button"
                    className="terravia-pad-btn"
                    aria-label="Descend"
                    onPointerDown={() => setMobileInput({ vertical: -1 })}
                    onPointerUp={() => setMobileInput({ vertical: 0 })}
                    onPointerLeave={() => setMobileInput({ vertical: 0 })}
                  >
                    <MoveDown size={13} />
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
