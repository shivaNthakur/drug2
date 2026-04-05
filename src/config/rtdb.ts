/** Must match ESP32 paths in arduino/sensor.ino */
export const RTDB_DEFAULT_LIVE_PATH =
  import.meta.env.VITE_RTDB_LIVE_PATH || '/devices/container_1/live'

export const RTDB_DEFAULT_HISTORY_PATH =
  import.meta.env.VITE_RTDB_HISTORY_PATH || '/devices/container_1/history'
