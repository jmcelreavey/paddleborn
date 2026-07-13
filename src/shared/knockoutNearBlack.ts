/**
 * Full-edge flood-fill of near-black → transparent, then fringe erode.
 * AI plates often ship as opaque #000 squares; atlas blit only skips a=0.
 * Mirrors tools/lora-png-utils.mjs for runtime / unit-test use.
 */
export function knockoutNearBlackRgba(
  data: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  threshold = 36,
): void {
  const isBg = (pi: number, thr = threshold) => {
    const a = data[pi + 3] ?? 0;
    if (a < 8) return true;
    const r = data[pi] ?? 0;
    const g = data[pi + 1] ?? 0;
    const b = data[pi + 2] ?? 0;
    return r <= thr && g <= thr && b <= thr;
  };

  const visited = new Uint8Array(width * height);
  const stack: number[] = [];
  const pushSeed = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const idx = y * width + x;
    if (visited[idx]) return;
    const pi = idx << 2;
    if (!isBg(pi)) return;
    stack.push(x, y);
  };

  for (let x = 0; x < width; x += 1) {
    pushSeed(x, 0);
    pushSeed(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    pushSeed(0, y);
    pushSeed(width - 1, y);
  }

  while (stack.length) {
    const y = stack.pop();
    const x = stack.pop();
    if (x === undefined || y === undefined) continue;
    if (x < 0 || y < 0 || x >= width || y >= height) continue;
    const idx = y * width + x;
    if (visited[idx]) continue;
    const pi = idx << 2;
    if (!isBg(pi)) continue;
    visited[idx] = 1;
    data[pi + 3] = 0;
    stack.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
  }

  const fringeThr = Math.max(threshold + 12, 48);
  for (let pass = 0; pass < 3; pass += 1) {
    const kill: number[] = [];
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const idx = y * width + x;
        const pi = idx << 2;
        if ((data[pi + 3] ?? 0) < 8) continue;
        if (!isBg(pi, fringeThr)) continue;
        let touchClear = false;
        for (let dy = -1; dy <= 1 && !touchClear; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
              touchClear = true;
              break;
            }
            if ((data[((ny * width + nx) << 2) + 3] ?? 0) < 8) {
              touchClear = true;
              break;
            }
          }
        }
        if (touchClear) kill.push(pi);
      }
    }
    for (const pi of kill) data[pi + 3] = 0;
  }
}
