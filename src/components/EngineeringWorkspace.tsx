import { BookOpen, Droplets, Sun, Wind, X, Zap } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  computeEngineeringSimulation,
  DEFAULT_ENGINEERING_PARAMS,
  type EngineeringParameters,
} from '../simulation/engineeringModel';
import { useTerraviaStore } from '../state/useTerraviaStore';
import type { SeasonId } from '../types/terravia';
import { formatTimeOfDay } from '../world/solarGeometry';

const SEASON_TABS: Array<{ id: SeasonId; label: string }> = [
  { id: 'winter_harvest', label: 'Winter Harvest' },
  { id: 'summer_dry', label: 'Dry Summer' },
  { id: 'monsoon', label: 'SW Monsoon' },
];

export function EngineeringWorkspace() {
  const open = useTerraviaStore((s) => s.engineeringOpen);
  const setEngineeringOpen = useTerraviaStore((s) => s.setEngineeringOpen);
  const assumptionsOpen = useTerraviaStore((s) => s.assumptionsOpen);
  const setAssumptionsOpen = useTerraviaStore((s) => s.setAssumptionsOpen);

  const timeOfDay = useTerraviaStore((s) => s.timeOfDay);
  const setTimeOfDay = useTerraviaStore((s) => s.setTimeOfDay);
  const season = useTerraviaStore((s) => s.season);
  const setSeason = useTerraviaStore((s) => s.setSeason);

  const [params, setParams] = useState<EngineeringParameters>(DEFAULT_ENGINEERING_PARAMS);

  const sim = useMemo(
    () => computeEngineeringSimulation(timeOfDay, season, params),
    [timeOfDay, season, params]
  );

  if (!open) return null;

  // Build SVG path strings for 24h Solar vs Demand chart
  const chartW = 440;
  const chartH = 140;
  const maxKw = Math.max(
    120,
    ...sim.hourlyProfile.map((p) => Math.max(p.solarKw, p.demandKw))
  );
  const toX = (h: number) => (h / 23) * chartW;
  const toY = (kw: number) => chartH - (kw / maxKw) * (chartH - 16) - 6;

  const solarPath = sim.hourlyProfile
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.hour).toFixed(1)} ${toY(p.solarKw).toFixed(1)}`)
    .join(' ');
  const demandPath = sim.hourlyProfile
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.hour).toFixed(1)} ${toY(p.demandKw).toFixed(1)}`)
    .join(' ');
  const markerX = toX(Math.min(23, Math.max(0, timeOfDay)));

  // Monthly rainfall harvest vs drip irrigation bars
  const maxWater = Math.max(
    450,
    ...sim.monthlyWater.map((m) => Math.max(m.harvestedM3, m.irrigationDemandM3))
  );

  return (
    <aside className="terravia-drawer" aria-label="Sustainable Architecture Engineering Workspace">
      <div className="terravia-drawer-header">
        <div>
          <span className="terravia-sim-banner">
            SIMULATED CONCEPTUAL ENGINEERING MODEL · NOT INSTALLED INFRASTRUCTURE
          </span>
          <h2 className="terravia-drawer-title">Environmental &amp; Energy Analysis</h2>
          <p className="terravia-drawer-sub">
            Nashik Climate Baseline (19.9975° N) · {sim.season.label} ({sim.season.monthsLabel})
          </p>
        </div>
        <button
          type="button"
          className="terravia-icon-btn"
          onClick={() => setEngineeringOpen(false)}
          aria-label="Close Engineering Workspace"
        >
          <X size={18} />
        </button>
      </div>

      <div className="terravia-drawer-body">
        {/* Season & Time-of-Day Sync Controls */}
        <section className="terravia-eng-section">
          <div className="terravia-preset-group">
            {SEASON_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`terravia-chip ${season === tab.id ? 'is-active' : ''}`}
                onClick={() => setSeason(tab.id)}
              >
                {tab.label}
              </button>
            ))}
            <button
              type="button"
              className="terravia-chip"
              onClick={() => setAssumptionsOpen(!assumptionsOpen)}
            >
              <BookOpen size={12} />
              <span>{assumptionsOpen ? 'Hide Formulas' : 'Formulas & Units'}</span>
            </button>
          </div>

          <div className="terravia-slider-row">
            <label htmlFor="eng-hour-slider">
              Solar Hour: <strong>{formatTimeOfDay(timeOfDay)}</strong> (Alt {sim.sunAltitudeDeg}° · Az {sim.sunAzimuthDeg}°)
            </label>
            <input
              id="eng-hour-slider"
              type="range"
              min={5.5}
              max={22.5}
              step={0.1}
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
              className="terravia-slider"
            />
          </div>
        </section>

        {/* Key Performance Indicators Grid */}
        <section className="terravia-kpi-grid" aria-label="Simulated Sustainability Indicators">
          <div className="terravia-kpi">
            <span className="terravia-kpi-icon"><Sun size={14} /></span>
            <span className="terravia-kpi-label">Solar PV Output (Sim.)</span>
            <strong className="terravia-kpi-val">{sim.instantSolarKw} kW</strong>
            <span className="terravia-kpi-meta">
              {sim.dailySolarKwh} kWh/day · {sim.installedPeakKwp} kWp array
            </span>
          </div>

          <div className="terravia-kpi">
            <span className="terravia-kpi-icon"><Zap size={14} /></span>
            <span className="terravia-kpi-label">Estate Load &amp; Offset</span>
            <strong className="terravia-kpi-val">{sim.instantDemandKw} kW</strong>
            <span className="terravia-kpi-meta">
              {sim.solarOffsetPercent}% daily solar offset ({sim.annualCo2AvoidedTonnes} tCO₂e/yr)
            </span>
          </div>

          <div className="terravia-kpi">
            <span className="terravia-kpi-icon"><Wind size={14} /></span>
            <span className="terravia-kpi-label">Pavilion Daylighting</span>
            <strong className="terravia-kpi-val">{sim.currentInteriorLux} lux</strong>
            <span className="terravia-kpi-meta">
              {sim.daylightAutonomyPercent}% UDI · {sim.passiveCoolingSavingsPercent}% shading gain
            </span>
          </div>

          <div className="terravia-kpi">
            <span className="terravia-kpi-icon"><Droplets size={14} /></span>
            <span className="terravia-kpi-label">Rainwater Irrigation</span>
            <strong className="terravia-kpi-val">{sim.irrigationRainwaterCoveragePercent}%</strong>
            <span className="terravia-kpi-meta">
              {sim.annualRainwaterHarvestM3.toLocaleString()} m³/yr captured vs {sim.annualIrrigationDemandM3.toLocaleString()} m³ drip
            </span>
          </div>
        </section>

        {/* 24-Hour Solar PV vs Building Demand Chart */}
        <section className="terravia-chart-card">
          <div className="terravia-chart-head">
            <h3>Simulated 24-Hour Solar Generation vs Building Demand (kW)</h3>
            <div className="terravia-legend">
              <span className="leg-solar">Solar PV</span>
              <span className="leg-demand">Estate Demand</span>
            </div>
          </div>
          <svg viewBox={`0 0 ${chartW} ${chartH}`} className="terravia-svg-chart" role="img" aria-label="24-hour energy chart">
            <line x1={0} y1={chartH - 6} x2={chartW} y2={chartH - 6} stroke="rgba(255,255,255,0.12)" />
            <line x1={markerX} y1={4} x2={markerX} y2={chartH - 6} stroke="#e3b671" strokeDasharray="3 3" />
            <path d={demandPath} fill="none" stroke="#c86d4d" strokeWidth="2.2" />
            <path d={solarPath} fill="none" stroke="#e4b054" strokeWidth="2.4" />
          </svg>
          <div className="terravia-axis-labels">
            <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span>
          </div>
        </section>

        {/* Monthly Rainwater Harvest vs Vineyard Drip Demand */}
        <section className="terravia-chart-card">
          <div className="terravia-chart-head">
            <h3>Monthly Rainwater Catchment vs Drip Irrigation Model (m³)</h3>
            <div className="terravia-legend">
              <span className="leg-rain">Rainwater Yield</span>
              <span className="leg-irr">Drip Demand</span>
            </div>
          </div>
          <div className="terravia-bar-grid" role="img" aria-label="Monthly rainwater and irrigation balance">
            {sim.monthlyWater.map((m) => (
              <div key={m.month} className="terravia-bar-col" title={`${m.month}: ${m.harvestedM3} m³ captured vs ${m.irrigationDemandM3} m³ demand`}>
                <div className="terravia-bars">
                  <div
                    className="bar-rain"
                    style={{ height: `${Math.max(2, (m.harvestedM3 / maxWater) * 100)}%` }}
                  />
                  <div
                    className="bar-irr"
                    style={{ height: `${Math.max(2, (m.irrigationDemandM3 / maxWater) * 100)}%` }}
                  />
                </div>
                <span>{m.month}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Parametric Scenario Explorers */}
        <section className="terravia-eng-section">
          <h3>Conceptual System Sizing Parameters (Interactive)</h3>
          <div className="terravia-param-grid">
            <label>
              <span>Solar Collector Area: <strong>{params.pvAreaM2} m²</strong></span>
              <input
                type="range"
                min={600}
                max={2600}
                step={20}
                value={params.pvAreaM2}
                onChange={(e) => setParams({ ...params, pvAreaM2: Number(e.target.value) })}
                className="terravia-slider"
              />
            </label>
            <label>
              <span>Catchment Area: <strong>{params.catchmentAreaM2} m²</strong></span>
              <input
                type="range"
                min={1500}
                max={5500}
                step={50}
                value={params.catchmentAreaM2}
                onChange={(e) => setParams({ ...params, catchmentAreaM2: Number(e.target.value) })}
                className="terravia-slider"
              />
            </label>
            <label>
              <span>Cistern Storage: <strong>{params.cisternCapacityM3} m³</strong></span>
              <input
                type="range"
                min={200}
                max={1400}
                step={25}
                value={params.cisternCapacityM3}
                onChange={(e) => setParams({ ...params, cisternCapacityM3: Number(e.target.value) })}
                className="terravia-slider"
              />
            </label>
            <label>
              <span>Vineyard Block Area: <strong>{params.vineyardAreaHa.toFixed(1)} ha</strong></span>
              <input
                type="range"
                min={1.0}
                max={8.0}
                step={0.2}
                value={params.vineyardAreaHa}
                onChange={(e) => setParams({ ...params, vineyardAreaHa: Number(e.target.value) })}
                className="terravia-slider"
              />
            </label>
          </div>
        </section>

        {assumptionsOpen && (
          <section className="terravia-assumptions">
            <h3>Documented Assumptions &amp; Equations</h3>
            <ul>
              <li>
                <strong>Solar Geometry:</strong> Computed analytically for Nashik latitude <code>19.9975° N</code>, seasonal declination (−18.5° Winter, +16.5° Summer, +14.0° Monsoon) and 18° SSW array pitch.
              </li>
              <li>
                <strong>PV Generation:</strong> <code>P(t) = I_tilt(t) · A_pv · η_STC (21.2%) · PR (0.80)</code>. CO₂e avoidance uses India CEA baseline factor <code>0.716 kg CO₂e/kWh</code>.
              </li>
              <li>
                <strong>Rainwater Yield:</strong> <code>Q_m = (R_m / 1000) · A_catch · C_comp (0.74) · 0.92</code> against ~1,092 mm Nashik monsoon rainfall profile.
              </li>
              <li>
                <strong>Drip Irrigation:</strong> <code>D_m = max(0, ETo · (0.65 / 0.90) · days · A_vine - Rain_eff)</code> buffered by conceptual cistern volume.
              </li>
              <li>
                <strong>Natural Lighting:</strong> <code>E_int = E_ext · 0.048 · WWR · (1 - 0.45 · S_shade)</code> targeting Useful Daylight Illuminance (300–3,000 lux).
              </li>
            </ul>
          </section>
        )}
      </div>
    </aside>
  );
}
