/** Decode time component from Firebase Realtime Database push IDs (chronological ordering). */
const PUSH_CHARS = '-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz'

export function pushIdToUnixMillis(id: string): number {
  if (!id || id.length < 8) return Date.now()
  let timestamp = 0
  for (let i = 0; i < 8; i++) {
    const idx = PUSH_CHARS.indexOf(id[i]!)
    if (idx < 0) return Date.now()
    timestamp = timestamp * 64 + idx
  }
  return timestamp
}
