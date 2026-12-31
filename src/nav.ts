import { DX, DY, W, H } from './config';

/**
 * Jalur tercepat (Dijkstra) dari satu petak ke petak lain. `cost` mengembalikan detik untuk masuk ke petak itu, atau Infinity bila mustahil.
 * Bila tujuan tak terjangkau, hasilnya jalur ke petak terjangkau yang paling dekat dengannya.
 */
export function plan(fx: number, fy: number, gx: number, gy: number, cost: (x: number, y: number, dir: number) => number) {
  const y0 = Math.max(0, Math.min(fy, gy) - 12), y1 = Math.min(H - 1, Math.max(fy, gy) + 12), start = fy * W + fx, goal = gy * W + gx;
  const dist = new Float64Array(W * H).fill(Infinity), prev = new Int32Array(W * H).fill(-1), heap: [number, number][] = [[0, start]];
  const push = (n: [number, number]) => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (; ;) { let m = i; const l = 2 * i + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  dist[start] = 0; let best = start, near = Math.hypot(fx - gx, fy - gy), found = false;
  while (heap.length) {
    const [d, k] = pop(); if (d > dist[k]) continue;
    const x = k % W, y = (k / W) | 0; if (k === goal) { best = k; found = true; break; }
    const n = Math.hypot(x - gx, y - gy); if (n < near - 1e-6) { near = n; best = k; }
    for (let i = 0; i < 4; i++) { const nx = x + DX[i], ny = y + DY[i]; if (nx < 0 || nx >= W || ny < y0 || ny > y1) continue; const c = d + cost(nx, ny, i), nk = ny * W + nx; if (c < dist[nk]) { dist[nk] = c; prev[nk] = k; push([c, nk]); } }
  }
  const path: number[] = []; for (let k = best; k !== start && k >= 0; k = prev[k]) path.unshift(k);
  return { path, found };
}
