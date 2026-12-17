import type { SeasonId } from '../types/terravia';
import { computeNashikSolarPosition } from '../world/solarGeometry';

/**
 * Simulated Sustainable Architecture & Environmental Engineering Model for TERRAVIA.
 *
 * IMPORTANT DISCLOSURE:
 * All numerical outputs in this module are SYNTHETIC / SIMULATED conceptual estimates
 * based on Nashik climate baselines (latitude 19.9975° N, ~1,100 mm annual rainfall,
 * ~5.25 kWh/m²/day global horizontal irradiance) and documented architectural assumptions.
 * They do NOT represent Sula Vineyards' actual metered infrastructure or engineering drawings.
 */

export interface EngineeringParameters {
  /** Conceptual total solar PV collector area (m²) across winery wing & pergola canopies */
  pvAreaM2: number;
  /** Module STC efficiency (fraction, e.g., 0.212 = 21.2%) */
  pvEfficiency: number;
  /** System performance ratio accounting for inverter, thermal derating & soiling */
  pvPerformanceRatio: number;
  /** Conceptual roof + paved hardscape catchment area (m²) */
  catchmentAreaM2: number;
  /** Conceptual underground rainwater cistern storage capacity (m³) */
  cisternCapacityM3: number;
  /** Conceptual irrigated vineyard block area represented on site (hectares) */
  vineyardAreaHa: number;
  /** Glazed Window-to-Wall Ratio on Tasting Pavilion west/north facades */
  windowToWallRatio: number;
  /** Pergola & deep-eave overhang shading reduction factor (0..1) */
  shadingFactor: number;
}

export const DEFAULT_ENGINEERING_PARAMS: EngineeringParameters = {
  pvAreaM2: 1420,
  pvEfficiency: 0.212,
  pvPerformanceRatio: 0.80,
  catchmentAreaM2: 3250,
  cisternCapacityM3: 650,
  vineyardAreaHa: 3.6,
  windowToWallRatio: 0.56,
  shadingFactor: 0.34,
};

/** India CEA CO2 Baseline Grid Emission Factor (kg CO2e / kWh, weighted average). */
export const INDIA_GRID_EMISSION_FACTOR_KG_PER_KWH = 0.716;

export interface SeasonalClimateSpec {
  id: SeasonId;
  label: string;
  monthsLabel: string;
  /** Mean Global Horizontal Irradiation (kWh/m²/day) for Nashik */
  ghiKwhPerM2Day: number;
  /** Mean monthly rainfall (mm) during season */
  monthlyRainfallMm: number;
  /** Reference vineyard crop evapotranspiration ETo (mm/day) */
  etoMmPerDay: number;
  /** Winery cooling & hospitality baseline HVAC load multiplier */
  coolingDemandMultiplier: number;
  /** Atmospheric sky clearness index Kt */
  clearnessIndex: number;
}

export const SEASON_SPECS: Record<SeasonId, SeasonalClimateSpec> = {
  winter_harvest: {
    id: 'winter_harvest',
    label: 'Winter Harvest',
    monthsLabel: 'Nov – Feb',
    ghiKwhPerM2Day: 5.35,
    monthlyRainfallMm: 14,
    etoMmPerDay: 3.6,
    coolingDemandMultiplier: 1.0,
    clearnessIndex: 0.72,
  },
  summer_dry: {
    id: 'summer_dry',
    label: 'Dry Summer',
    monthsLabel: 'Mar – May',
    ghiKwhPerM2Day: 6.45,
    monthlyRainfallMm: 18,
    etoMmPerDay: 5.8,
    coolingDemandMultiplier: 1.38,
    clearnessIndex: 0.76,
  },
  monsoon: {
    id: 'monsoon',
    label: 'SW Monsoon',
    monthsLabel: 'Jun – Sep',
    ghiKwhPerM2Day: 3.75,
    monthlyRainfallMm: 245,
    etoMmPerDay: 2.1,
    coolingDemandMultiplier: 0.92,
    clearnessIndex: 0.44,
  },
};

export interface HourlyEnergyPoint {
  hour: number;
  solarKw: number;
  demandKw: number;
  netGridKw: number;
  interiorLux: number;
}

export interface MonthlyWaterPoint {
  month: string;
  rainfallMm: number;
  harvestedM3: number;
  irrigationDemandM3: number;
  cisternLevelM3: number;
}

export interface EngineeringSummary {
  isSimulated: true;
  season: SeasonalClimateSpec;
  currentHour: number;
  sunAltitudeDeg: number;
  sunAzimuthDeg: number;
  /** Instantaneous solar PV output (kW) at currentHour */
  instantSolarKw: number;
  /** Instantaneous building & winery demand (kW) at currentHour */
  instantDemandKw: number;
  /** Daily conceptual solar generation (kWh/day) */
  dailySolarKwh: number;
  /** Daily conceptual electricity demand (kWh/day) */
  dailyDemandKwh: number;
  /** Solar offset fraction (%) */
  solarOffsetPercent: number;
  /** Installed conceptual peak capacity (kWp) */
  installedPeakKwp: number;
  /** Instantaneous conceptual interior daylight illuminance (lux) */
  currentInteriorLux: number;
  /** Useful daylight illuminance compliance (% of daylight hours >= 300 lux without glare) */
  daylightAutonomyPercent: number;
  /** Passive shading cooling load reduction (%) */
  passiveCoolingSavingsPercent: number;
  /** Annual simulated rainwater catchment yield (m³/yr) */
  annualRainwaterHarvestM3: number;
  /** Annual simulated vineyard drip irrigation demand (m³/yr) */
  annualIrrigationDemandM3: number;
  /** Share of vineyard drip irrigation met by harvested rainwater (%) */
  irrigationRainwaterCoveragePercent: number;
  /** Simulated annual CO2e avoided by rooftop solar (tonnes CO2e/yr) */
  annualCo2AvoidedTonnes: number;
  hourlyProfile: HourlyEnergyPoint[];
  monthlyWater: MonthlyWaterPoint[];
}

/**
 * Representative Nashik monthly rainfall distribution summing to ~1,092 mm/yr
 * (heavily concentrated in June–September southwest monsoon).
 */
const NASHIK_MONTHLY_RAINFALL_MM: Array<{ month: string; mm: number; eto: number }> = [
  { month: 'Jan', mm: 6, eto: 3.4 },
  { month: 'Feb', mm: 4, eto: 4.1 },
  { month: 'Mar', mm: 8, eto: 5.2 },
  { month: 'Apr', mm: 16, eto: 6.1 },
  { month: 'May', mm: 30, eto: 6.3 },
  { month: 'Jun', mm: 192, eto: 4.0 },
  { month: 'Jul', mm: 318, eto: 2.3 },
  { month: 'Aug', mm: 274, eto: 2.2 },
  { month: 'Sep', mm: 196, eto: 3.0 },
  { month: 'Oct', mm: 40, eto: 3.7 },
  { month: 'Nov', mm: 14, eto: 3.5 },
  { month: 'Dec', mm: 6, eto: 3.2 },
];

export function computeEngineeringSimulation(
  hour: number,
  seasonId: SeasonId,
  params: EngineeringParameters = DEFAULT_ENGINEERING_PARAMS
): EngineeringSummary {
  const season = SEASON_SPECS[seasonId];
  const installedPeakKwp = params.pvAreaM2 * params.pvEfficiency; // 1 kW/m² STC irradiance

  // 24-hour energy & natural daylight calculation
  const hourlyProfile: HourlyEnergyPoint[] = [];
  let dailySolarKwh = 0;
  let dailyDemandKwh = 0;
  let daylightHoursInBand = 0;
  let totalDaylightHours = 0;

  for (let h = 0; h < 24; h++) {
    const solarPos = computeNashikSolarPosition(h + 0.5, seasonId);
    const sinAlt = Math.max(0, Math.sin((solarPos.altitudeDeg * Math.PI) / 180));
    // Clear-sky irradiance scaled by seasonal GHI ratio against ideal daily clear integral
    const irradianceKwPerM2 =
      sinAlt > 0 ? Math.min(1.05, 0.96 * season.clearnessIndex * Math.pow(sinAlt, 0.85) * 1.32) : 0;

    // 18°-tilted collector gain factor in Nashik latitude
    const tiltFactor = 1.04;
    const solarKw = irradianceKwPerM2 * tiltFactor * installedPeakKwp * params.pvPerformanceRatio;

    // Conceptual estate electrical demand (kW):
    // - Winery cold-storage & fermentation chillers base + daytime thermal peak (~38-68 kW)
    // - Hospitality Tasting Room HVAC, kitchen & architectural lighting (~14-44 kW)
    const chillerKw = (36 + 22 * Math.exp(-Math.pow((h - 14.5) / 4.5, 2))) * season.coolingDemandMultiplier;
    const hospitalityKw =
      h >= 10 && h <= 22
        ? 24 + 18 * Math.exp(-Math.pow((h - 17.5) / 3.2, 2)) * season.coolingDemandMultiplier
        : 8;
    const eveningLightingKw = h >= 18 || h <= 6 ? 9.5 : 2.5;
    const demandKw = chillerKw + hospitalityKw + eveningLightingKw;

    // Conceptual Tasting Pavilion natural daylight illuminance (lux):
    // External horizontal illuminance ~ 115,000 lux * sinAlt * clearness; Daylight Factor ~ 3.4% weighted by WWR and shading
    const externalLux = sinAlt * 112000 * (0.45 + 0.55 * season.clearnessIndex);
    const daylightFactor = 0.048 * params.windowToWallRatio * (1.0 - params.shadingFactor * 0.45);
    const interiorLux = externalLux * daylightFactor;

    if (sinAlt > 0.05) {
      totalDaylightHours++;
      if (interiorLux >= 300 && interiorLux <= 3000) {
        daylightHoursInBand++;
      }
    }

    dailySolarKwh += solarKw;
    dailyDemandKwh += demandKw;

    hourlyProfile.push({
      hour: h,
      solarKw: round1(solarKw),
      demandKw: round1(demandKw),
      netGridKw: round1(demandKw - solarKw),
      interiorLux: Math.round(interiorLux),
    });
  }

  // Exact current hour evaluation
  const currentPos = computeNashikSolarPosition(hour, seasonId);
  const currSinAlt = Math.max(0, Math.sin((currentPos.altitudeDeg * Math.PI) / 180));
  const currIrr =
    currSinAlt > 0 ? Math.min(1.05, 0.96 * season.clearnessIndex * Math.pow(currSinAlt, 0.85) * 1.32) : 0;
  const instantSolarKw = round1(currIrr * 1.04 * installedPeakKwp * params.pvPerformanceRatio);

  const currChiller =
    (36 + 22 * Math.exp(-Math.pow((hour - 14.5) / 4.5, 2))) * season.coolingDemandMultiplier;
  const currHosp =
    hour >= 10 && hour <= 22
      ? 24 + 18 * Math.exp(-Math.pow((hour - 17.5) / 3.2, 2)) * season.coolingDemandMultiplier
      : 8;
  const currLight = hour >= 18 || hour <= 6 ? 9.5 : 2.5;
  const instantDemandKw = round1(currChiller + currHosp + currLight);

  const currExternalLux = currSinAlt * 112000 * (0.45 + 0.55 * season.clearnessIndex);
  const currDF = 0.048 * params.windowToWallRatio * (1.0 - params.shadingFactor * 0.45);
  const currentInteriorLux = Math.round(currExternalLux * currDF);

  const solarOffsetPercent = round1(Math.min(140, (dailySolarKwh / Math.max(1, dailyDemandKwh)) * 100));
  const daylightAutonomyPercent =
    totalDaylightHours > 0 ? Math.round((daylightHoursInBand / totalDaylightHours) * 100) : 0;

  // Passive solar shading + cross-ventilation courtyard cooling savings
  const passiveCoolingSavingsPercent = round1(14 + params.shadingFactor * 26);

  // Annual rainwater catchment & vineyard drip irrigation water balance
  // Runoff coefficient weighted: 0.85 roof + 0.55 cobble court => 0.74 composite, minus 8% first-flush filtration loss
  const compositeRunoffCoeff = 0.74 * 0.92;
  // Vineyard crop coefficient Kc ~ 0.65 with drip irrigation application efficiency 0.90
  const kcDrip = 0.65 / 0.9;
  const areaM2Vineyard = params.vineyardAreaHa * 10000;

  let annualRainwaterHarvestM3 = 0;
  let annualIrrigationDemandM3 = 0;
  let annualMetByRainwaterM3 = 0;
  let cisternStorage = params.cisternCapacityM3 * 0.25;

  const monthlyWater: MonthlyWaterPoint[] = [];
  for (const m of NASHIK_MONTHLY_RAINFALL_MM) {
    const days = 30.4;
    const harvested = (m.mm / 1000) * params.catchmentAreaM2 * compositeRunoffCoeff;
    // Effective rainfall directly wetting vineyard rootzone (~35% of monthly rain, capped at crop ET)
    const grossCropNeedM3 = ((m.eto * kcDrip * days) / 1000) * areaM2Vineyard;
    const effectiveRainCreditM3 = Math.min(grossCropNeedM3 * 0.6, ((m.mm * 0.35) / 1000) * areaM2Vineyard);
    const irrigationDemand = Math.max(0, grossCropNeedM3 - effectiveRainCreditM3);

    const available = cisternStorage + harvested;
    const drawnFromCistern = Math.min(available, irrigationDemand);
    cisternStorage = Math.min(params.cisternCapacityM3, Math.max(0, available - drawnFromCistern));

    annualRainwaterHarvestM3 += harvested;
    annualIrrigationDemandM3 += irrigationDemand;
    annualMetByRainwaterM3 += drawnFromCistern;

    monthlyWater.push({
      month: m.month,
      rainfallMm: m.mm,
      harvestedM3: Math.round(harvested),
      irrigationDemandM3: Math.round(irrigationDemand),
      cisternLevelM3: Math.round(cisternStorage),
    });
  }

  // Annual solar generation average weighted across Nashik year (avg ~5.1 kWh/m2/day)
  const annualSolarKwh = installedPeakKwp * params.pvPerformanceRatio * 5.1 * 365 * 0.88;
  const annualCo2AvoidedTonnes = round1((annualSolarKwh * INDIA_GRID_EMISSION_FACTOR_KG_PER_KWH) / 1000);

  return {
    isSimulated: true,
    season,
    currentHour: hour,
    sunAltitudeDeg: round1(currentPos.altitudeDeg),
    sunAzimuthDeg: round1(currentPos.azimuthDeg),
    instantSolarKw,
    instantDemandKw,
    dailySolarKwh: round1(dailySolarKwh),
    dailyDemandKwh: round1(dailyDemandKwh),
    solarOffsetPercent,
    installedPeakKwp: round1(installedPeakKwp),
    currentInteriorLux,
    daylightAutonomyPercent,
    passiveCoolingSavingsPercent,
    annualRainwaterHarvestM3: Math.round(annualRainwaterHarvestM3),
    annualIrrigationDemandM3: Math.round(annualIrrigationDemandM3),
    irrigationRainwaterCoveragePercent: round1(
      (annualMetByRainwaterM3 / Math.max(1, annualIrrigationDemandM3)) * 100
    ),
    annualCo2AvoidedTonnes,
    hourlyProfile,
    monthlyWater,
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
