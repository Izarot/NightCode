export const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);

export const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

export const lerp = (a, b, t) => a + (b - a) * t;

export const rotatePoint = (x, y, angle) => ({
    x: x * Math.cos(angle) - y * Math.sin(angle),
    y: x * Math.sin(angle) + y * Math.cos(angle)
});

export const pointToSegmentDist = (px, py, x1, y1, x2, y2) => {
    const l2 = dist(x1, y1, x2, y2) ** 2;
    if (l2 === 0) return dist(px, py, x1, y1);
    let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
    t = clamp(t, 0, 1);
    return dist(px, py, x1 + t * (x2 - x1), y1 + t * (y2 - y1));
};

export const getSegmentNormal = (x1, y1, x2, y2) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    return { x: -dy / len, y: dx / len };
};