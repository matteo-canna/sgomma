export const defaults = { reverse: false, gain: 1, tilt: false, eco: false, feedback: true, custom: {} };
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export function rects(w, h, p) {
  const gap = 8,
    side = clamp(w * 0.24, 80, 172),
    mid = clamp(w * 0.17, 76, 126),
    split = Math.floor((h - gap) / 2);
  const values = {
    wheel: [0, 0, w - side - mid - 2 * gap, h],
    item: [w - side - mid - gap, 0, mid, split],
    boost: [w - side - mid - gap, split + gap, mid, split],
    gas: [w - side, 0, side, split],
    brake: [w - side, split + gap, side, split],
  };
  return Object.fromEntries(
    Object.entries(values).map(([id, [x, y, a, b]]) => {
      const c = p.custom[id] || {},
        width = clamp(a * (c.scale || 1), 44, w),
        height = clamp(b * (c.scale || 1), 44, h);
      const left = clamp(c.x == null ? x + (a - width) / 2 : c.x * w - width / 2, 0, w - width);
      return [
        id,
        {
          left: p.reverse ? w - left - width : left,
          top: clamp(c.y == null ? y + (b - height) / 2 : c.y * h - height / 2, 0, h - height),
          width,
          height,
        },
      ];
    }),
  );
}
export function hit(boxes, x, y) {
  return Object.keys(boxes)
    .reverse()
    .find((k) => {
      const b = boxes[k];
      return x >= b.left && x < b.left + b.width && y >= b.top && y < b.top + b.height;
    });
}
export function overlap(boxes) {
  return Object.values(boxes).some((a, i, v) =>
    v
      .slice(i + 1)
      .some(
        (b) =>
          Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left) > 0.1 &&
          Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top) > 0.1,
      ),
  );
}
