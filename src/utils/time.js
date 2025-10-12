export function msToClock(ms) {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return '00:00.000';
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const msPart = Math.floor(ms % 1000);
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  return `${pad(m)}:${pad(s)}.${pad(msPart, 3)}`;
}
