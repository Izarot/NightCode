export const PALETTE = [
  { h: 0, s: 100, l: 50 },   // red
  { h: 30, s: 100, l: 50 },  // orange
  { h: 60, s: 100, l: 50 },  // yellow
  { h: 120, s: 100, l: 50 }, // lime
  { h: 180, s: 100, l: 50 }, // cyan
  { h: 240, s: 100, l: 50 }, // blue
  { h: 280, s: 100, l: 50 }, // purple
  { h: 320, s: 100, l: 50 }  // pink
];
export function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = x => Math.round(255 * x).toString(16).padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}
export function lerpHSL(h1, s1, l1, h2, s2, l2, t) {
  const dh = ((h2 - h1 + 180) % 360) - 180;
  return {
    h: (h1 + dh * t + 360) % 360,
    s: lerp(s1, s2, t),
    l: lerp(l1, l2, t)
  };
}
export function hexToHSL(hex) {
  const r = parseInt(hex.slice(1,3),16)/255;
  const g = parseInt(hex.slice(3,5),16)/255;
  const b = parseInt(hex.slice(5,7),16)/255;
  const max = Math.max(r,g,b), min = Math.min(r,g,b);
  let h, s, l = (max+min)/2;
  if (max === min) { h = s = 0; }
  else {
    const d = max - min;
    s = l > 0.5 ? d/(2-max-min) : d/(max+min);
    switch(max) {
      case r: h = (g-b)/d + (g<b?6:0); break;
      case g: h = (b-r)/d + 2; break;
      case b: h = (r-g)/d + 4; break;
    }
    h *= 60;
  }
  return { h, s: s*100, l: l*100 };
}
import { lerp } from './math.js';