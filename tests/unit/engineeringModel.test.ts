import { describe, expect, it } from 'vitest';
import {
  computeEngineeringSimulation,
  DEFAULT_ENGINEERING_PARAMS,
} from '../../src/simulation/engineeringModel';

describe('TERRAVIA Engineering Simulation Model', () => {
  it('marks all outputs explicitly as simulated conceptual data', () => {
    const sim = computeEngineeringSimulation(12.5, 'winter_harvest');
    expect(sim.isSimulated).toBe(true);
    expect(sim.hourlyProfile).toHaveLength(24);
    expect(sim.monthlyWater).toHaveLength(12);
  });

  it('produces zero solar generation at midnight and positive peak at midday', () => {
    const midnight = computeEngineeringSimulation(0.5, 'winter_harvest');
    const midday = computeEngineeringSimulation(12.5, 'winter_harvest');
    expect(midnight.instantSolarKw).toBe(0);
    expect(midnight.currentInteriorLux).toBe(0);
    expect(midday.instantSolarKw).toBeGreaterThan(100);
    expect(midday.currentInteriorLux).toBeGreaterThan(300);
  });

  it('orders seasonal daily solar yield physically (Summer > Winter > Monsoon)', () => {
    const summer = computeEngineeringSimulation(12, 'summer_dry');
    const winter = computeEngineeringSimulation(12, 'winter_harvest');
    const monsoon = computeEngineeringSimulation(12, 'monsoon');

    expect(summer.dailySolarKwh).toBeGreaterThan(winter.dailySolarKwh);
    expect(winter.dailySolarKwh).toBeGreaterThan(monsoon.dailySolarKwh);
  });

  it('models Nashik southwest monsoon concentration (Jun-Sep > 75% of annual harvest)', () => {
    const sim = computeEngineeringSimulation(12, 'monsoon');
    const monsoonMonths = new Set(['Jun', 'Jul', 'Aug', 'Sep']);
    const monsoonHarvest = sim.monthlyWater
      .filter((m) => monsoonMonths.has(m.month))
      .reduce((acc, m) => acc + m.harvestedM3, 0);

    expect(monsoonHarvest / sim.annualRainwaterHarvestM3).toBeGreaterThan(0.75);
    expect(sim.irrigationRainwaterCoveragePercent).toBeGreaterThan(0);
    expect(sim.irrigationRainwaterCoveragePercent).toBeLessThanOrEqual(100);
  });

  it('scales PV capacity and CO2 avoidance linearly with collector area', () => {
    const base = computeEngineeringSimulation(12, 'winter_harvest', DEFAULT_ENGINEERING_PARAMS);
    const doubled = computeEngineeringSimulation(12, 'winter_harvest', {
      ...DEFAULT_ENGINEERING_PARAMS,
      pvAreaM2: DEFAULT_ENGINEERING_PARAMS.pvAreaM2 * 2,
    });

    expect(doubled.installedPeakKwp).toBeCloseTo(base.installedPeakKwp * 2, 0);
    expect(doubled.dailySolarKwh).toBeCloseTo(base.dailySolarKwh * 2, 0);
    expect(doubled.annualCo2AvoidedTonnes).toBeCloseTo(base.annualCo2AvoidedTonnes * 2, 0);
  });
});
