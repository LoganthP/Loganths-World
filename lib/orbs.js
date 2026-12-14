export function arrange(items, w, h) {
  const count = items.length;
  const columns = Math.max(
    1,
    Math.min(count, Math.round(Math.sqrt(((count * w) / h) * 0.82))),
  );
  const rows = Math.ceil(count / columns),
    r = Math.min(79, w / (columns * 2.25 + 1), h / (rows * 2.16 + 0.8));
  return items.map((item, i) => {
    const row = Math.floor(i / columns),
      length = Math.min(columns, count - row * columns);
    const x =
      ((i % columns) - (length - 1) / 2) * 2.17 * r +
      ((row % 2) - 0.5) * 0.53 * r;
    const y = ((rows - 1) * 0.5 - row) * 2.04 * r;
    return { item, x, y, homeX: x, homeY: y, vx: 0, vy: 0, r, scale: 1 };
  });
}
// Give each crossed sphere an impulse even if the pointer crosses it between frames.
export function sweep(balls, pointer, x, y, focus) {
  const dx = x - pointer.x,
    dy = y - pointer.y,
    len = Math.hypot(dx, dy);
  if (!len) return;
  for (const b of balls) {
    if (b.item.id === focus) continue;
    const along = Math.max(
      0,
      Math.min(
        1,
        ((b.x - pointer.x) * dx + (b.y - pointer.y) * dy) / (len * len),
      ),
    );
    const ax = b.x - pointer.x - along * dx,
      ay = b.y - pointer.y - along * dy,
      dist = Math.hypot(ax, ay);
    const falloff =
      Math.max(
        0,
        1 -
          dist /
            ((1.5 + Math.min(1, (pointer.speed || 0) / 1200) * 0.65) * b.r),
      ) ** 2;
    const kick =
      falloff *
      Math.min(1, len / b.r) *
      Math.min(b.r * 20, (pointer.speed || 0) * 0.48);
    b.vx += kick * ((0.48 * dx) / len + (0.52 * ax) / (dist || 1));
    b.vy += kick * ((0.48 * dy) / len + (0.52 * ay) / (dist || 1));
  }
}
export function simulate(balls, w, h, pointer, seconds, time, focus) {
  const count = Math.min(6, Math.ceil(seconds * 90)),
    dt = Math.min(seconds, 0.066) / Math.max(1, count);
  for (let tick = 0; tick < count; tick++) {
    for (const [i, b] of balls.entries()) {
      const selected = focus === b.item.id;
      b.scale +=
        ((selected ? 1.36 : pointer.hover === b ? 1.12 : 1) - b.scale) *
        Math.min(1, dt * 10);
      if (b === pointer.held) {
        b.x = pointer.x;
        b.y = pointer.y;
        continue;
      }
      let dx = b.x - pointer.x,
        dy = b.y - pointer.y,
        d = Math.hypot(dx, dy) || 0.001;
      const repel =
        pointer.active && !selected && !pointer.held
          ? Math.max(0, 1 - d / (1.95 * b.r)) ** 2 *
            (b.r * 58 + Math.min(b.r * 380, (pointer.speed || 0) * 10))
          : 0;
      const tx = selected
        ? 0
        : b.homeX + Math.cos(time * 0.91 + i * 2.4) * b.r * 0.3;
      const ty = selected
        ? 0
        : b.homeY + Math.sin(time * 1.1 + i * 1.74) * b.r * 0.34;
      const spring = selected ? 38 : 5.4;
      b.vx =
        (b.vx + ((tx - b.x) * spring + (repel * dx) / d) * dt) *
        Math.exp(-(selected ? 9 : 2.3) * dt);
      b.vy =
        (b.vy + ((ty - b.y) * spring + (repel * dy) / d) * dt) *
        Math.exp(-(selected ? 9 : 2.3) * dt);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    for (let i = 0; i < balls.length; i++)
      for (let j = 0; j < i; j++) {
        const a = balls[i],
          b = balls[j],
          dx = a.x - b.x,
          dy = a.y - b.y;
        const limit = a.r * a.scale + b.r * b.scale;
        if (dx * dx + dy * dy >= limit * limit) continue;
        const d = Math.hypot(dx, dy),
          nx = d ? dx / d : 1,
          ny = d ? dy / d : 0;
        const weight =
          a === pointer.held || a.item.id === focus
            ? 0
            : b === pointer.held || b.item.id === focus
              ? 1
              : 0.5;
        const impulse = Math.max(
          0,
          -1.57 * ((a.vx - b.vx) * nx + (a.vy - b.vy) * ny),
        );
        for (const [p, f] of [
          [a, weight],
          [b, weight - 1],
        ]) {
          p.x += nx * (limit - d) * f;
          p.y += ny * (limit - d) * f;
          p.vx += nx * impulse * f;
          p.vy += ny * impulse * f;
        }
      }
    for (const b of balls) {
      for (const [axis, range] of [
        ["x", w],
        ["y", h],
      ]) {
        const max = Math.max(0, range * 0.5 - b.r * b.scale - 2);
        if (Math.abs(b[axis]) > max) {
          b[axis] = Math.sign(b[axis]) * max;
          b["v" + axis] *= -0.6;
        }
      }
    }
  }
}
