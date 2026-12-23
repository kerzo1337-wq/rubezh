import type { WeatherProfileId } from '../WEATHER/weatherSystem';

export interface StealthSnapshot {
  /** 0.0 = deeply hidden in shadow/crouch, 1.0 = completely exposed */
  visibility: number;
  /** Current audible radius emitted by player movement (meters) */
  noiseRadius: number;
  /** Label for compact HUD tooltip/icon */
  concealment: 'hidden' | 'low' | 'exposed';
}

const WEATHER_LIGHT_FACTOR: Record<WeatherProfileId, number> = {
  clear_daylight: 1.0,
  warm_afternoon: 0.96,
  cold_overcast: 0.84,
  morning_mist: 0.72,
  dense_haze: 0.52,
  golden_sunset: 0.76,
  cloudy_evening: 0.56,
  clear_night: 0.34,
  cold_moonlit_night: 0.4,
};

/**
 * Computes real gameplay stealth visibility and movement noise radius from stance, speed,
 * interior shadow shelter, and dynamic weather/time-of-day lighting.
 */
export function computePlayerStealth(params: {
  isCrouching: boolean;
  isMoving: boolean;
  isSprinting: boolean;
  indoors: boolean;
  weatherId: WeatherProfileId;
  auxiliaryPowerOn: boolean;
  speed: number;
}): StealthSnapshot {
  const weatherVis = WEATHER_LIGHT_FACTOR[params.weatherId] ?? 0.8;
  const shelterMult = params.indoors ? (params.auxiliaryPowerOn ? 0.72 : 0.48) : 1.0;
  const stanceMult = params.isCrouching ? 0.48 : params.isSprinting ? 1.2 : 0.88;
  const moveBonus = params.isMoving ? Math.min(0.24, params.speed * 0.04) : 0.0;

  const visibility = Math.max(0.14, Math.min(1.0, weatherVis * shelterMult * stanceMult + moveBonus));

  let noiseRadius = 2.0;
  if (params.isMoving) {
    if (params.isCrouching) noiseRadius = 3.5;
    else if (params.isSprinting) noiseRadius = 17.5;
    else noiseRadius = 8.5;
  }

  const concealment: StealthSnapshot['concealment'] =
    visibility < 0.38 ? 'hidden' : visibility < 0.68 ? 'low' : 'exposed';

  return { visibility, noiseRadius, concealment };
}
