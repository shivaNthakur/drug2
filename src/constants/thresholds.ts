/** Alert thresholds (competition / SOP table). */
export const TEMP_FAN_ON_C = 20
export const TEMP_ALERT_HIGH_C = 25
export const HUMIDITY_MIN_PCT = 30
export const HUMIDITY_MAX_PCT = 70
/** Battery — warning / critical (ESP can send voltage later). */
export const BATTERY_LOW_V = 3.6
export const BATTERY_CRITICAL_V = 3.3
/** MPU-6050: critical shock when equivalent g exceeds this (Arduino uses raw magnitude). */
export const SHOCK_CRITICAL_G = 1.0
/** Raw accel from your sketch ~ resting magnitude; used to scale to “g-like” units for UI. */
export const MPU_RAW_PER_G = 17000
