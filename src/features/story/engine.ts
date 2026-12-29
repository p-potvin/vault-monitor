import { themeColor } from '../../lib/themeColor';
import type { ChapterId, StoryModel } from './model';
import { dotCount } from './model';
import { INKS, areaOf, buildShape, scatter, type Area, type Hit, type Shape, type StoryWords } from './shapes';

const MOVE_MS = 1500;
/** Each dot leaves at its own time, up to this much later. */
const LAG_MS = 700;
/** The words of a drawing come in once most dots are in place. */
export const LABEL_DELAY_MS = 900;
/** A glow is this much wider than its dot. */
const HALO = 3;

/** A dot of light in the token's own colour, whatever its format. */
function makeSprite(token: string): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  const pen = sprite.getContext('2d')!;
  pen.fillStyle = themeColor(token);
  pen.fillRect(0, 0, 64, 64);
  const mask = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [stop, alpha] of [[0, 1], [0.3, 1], [0.36, 0.33], [1, 0]]) mask.addColorStop(stop, `rgb(0 0 0 / ${alpha})`);
  pen.globalCompositeOperation = 'destination-in';
  pen.fillStyle = mask;
  pen.fillRect(0, 0, 64, 64);
  pen.globalCompositeOperation = 'source-over';
  pen.fillStyle = themeColor('console-text-bright');
  pen.globalAlpha = 0.7;
  pen.beginPath();
  pen.arc(32, 32, 3, 0, Math.PI * 2);
  pen.fill();
  return sprite;
}

interface Snapshot { x: Float32Array; y: Float32Array; r: Float32Array; alpha: Float32Array; ink: Uint8Array }
const ease = (u: number) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);

/** Draws the dots and moves them from one chapter's shape to the next. Knows nothing of React. */
export class DotEngine {
  private readonly pen: CanvasRenderingContext2D;
  private readonly sprites = INKS.map(makeSprite);
  private readonly wire = themeColor('chart-ramp-1');
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly watcher: IntersectionObserver;
  private readonly total: number;
  /** Where `locate` leaves its answer: no garbage at each frame. */
  private readonly at = { x: 0, y: 0, r: 0, alpha: 0, ink: 0 };
  private area: Area = areaOf(1, 1);
  private shape: Shape | null = null;
  private from: Snapshot | null = null;
  private started = 0;
  private frame = 0;
  private onScreen = true;
  private hover: Hit | null = null;
  width = 0;
  height = 0;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly model: StoryModel) {
    this.pen = canvas.getContext('2d')!;
    this.total = dotCount(model);
    this.watcher = new IntersectionObserver((entries) => {
      this.onScreen = entries[entries.length - 1].isIntersecting;
      if (this.onScreen) this.wake();
    });
    this.watcher.observe(canvas);
  }

  /** Whether the size changed: the shape must then be shown again. */
  resize(): boolean {
    const width = this.canvas.clientWidth, height = this.canvas.clientHeight, density = Math.min(2, devicePixelRatio || 1);
    const [w, h] = [Math.round(width * density), Math.round(height * density)];
    if (!w || !h || (this.canvas.width === w && this.canvas.height === h && this.width === width)) return false;
    this.canvas.width = w;
    this.canvas.height = h;
    this.width = width;
    this.height = height;
    return true;
  }

  /** Sends the dots to a chapter, in flight or at once, and returns its shape for the words around them. */
  show(chapter: ChapterId, words: StoryWords, jump: boolean): { shape: Shape; moves: boolean } {
    const now = performance.now(), moves = this.shape !== null && !jump && !this.calm.matches;
    const from = moves ? this.snapshot(now) : null;
    this.area = areaOf(this.width, this.height);
    const shape = buildShape(chapter, this.model, this.total, this.width, this.height, words);
    if (from) {
      for (let i = 0; i < this.total; i += 1) {
        if (from.alpha[i] >= 0.02) continue;
        // A dot that was not showing fades in on the spot.
        from.x[i] = shape.x[i]; from.y[i] = shape.y[i]; from.r[i] = shape.r[i];
      }
    }
    this.shape = shape;
    this.from = from;
    this.started = now;
    this.hover = null;
    this.wake();
    return { shape, moves };
  }

  /** What is under a point of the canvas. Its dots stay lit while the others dim. */
  point(x: number, y: number): Hit | null { return this.light(this.shape?.hit(x, y) ?? null); }
  leave() { this.light(null); }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.watcher.disconnect();
    this.shape = null;
  }

  private light(hit: Hit | null) {
    const changed = hit?.group !== this.hover?.group;
    this.hover = hit;
    if (changed) this.wake();
    return hit;
  }

  private snapshot(now: number): Snapshot {
    const n = this.total, at = this.at;
    const shot = { x: new Float32Array(n), y: new Float32Array(n), r: new Float32Array(n), alpha: new Float32Array(n), ink: new Uint8Array(n) };
    for (let i = 0; i < n; i += 1) {
      this.locate(i, now);
      shot.x[i] = at.x; shot.y[i] = at.y; shot.r[i] = at.r; shot.alpha[i] = at.alpha; shot.ink[i] = at.ink;
    }
    return shot;
  }

  private locate(i: number, now: number) {
    const shape = this.shape!, from = this.from, at = this.at;
    let x = shape.x[i], y = shape.y[i];
    if (shape.galaxy && i < shape.size) {
      const { radius, q, angle, lift } = shape.galaxy;
      const turn = angle[i] + (this.calm.matches ? 0 : now * 0.00007 * (1.6 - q[i]));
      const gx = Math.cos(turn) * q[i], gy = Math.sin(turn) * q[i];
      x = this.area.cx + (gx + lift[i] * 0.3) * radius;
      y = this.area.cy + (gy * 0.42 + lift[i] + gx * 0.16) * radius;
    }
    at.x = x; at.y = y; at.r = shape.r[i]; at.alpha = shape.alpha[i]; at.ink = shape.ink[i];
    if (!from) return;
    const u = Math.max(0, Math.min(1, (now - this.started - scatter(i) * LAG_MS) / MOVE_MS));
    if (u >= 1) return;
    const e = ease(u), leaves = i >= shape.size;
    const dx = (leaves ? from.x[i] : x) - from.x[i], dy = (leaves ? from.y[i] : y) - from.y[i];
    const bend = Math.sin(u * Math.PI) * 0.22;
    at.x = from.x[i] + dx * e - dy * bend;
    at.y = from.y[i] + dy * e + dx * bend;
    at.r = from.r[i] + ((leaves ? from.r[i] : shape.r[i]) - from.r[i]) * e;
    at.alpha = from.alpha[i] + (shape.alpha[i] - from.alpha[i]) * e;
    if (u < 0.5 || leaves) at.ink = from.ink[i];
  }

  private wake() {
    if (!this.frame) this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    this.frame = 0;
    if (!this.shape || !this.width) return;
    if (this.from && now - this.started >= MOVE_MS + LAG_MS) this.from = null;
    this.paint(now);
    const alive = !this.calm.matches && (this.shape.galaxy || this.shape.trails);
    if (this.onScreen && (this.from || alive)) this.wake();
  };

  private paint(now: number) {
    const { pen, at } = this, shape = this.shape!, density = this.canvas.width / this.width;
    pen.setTransform(density, 0, 0, density, 0, 0);
    pen.globalCompositeOperation = 'source-over';
    pen.globalAlpha = 1;
    pen.clearRect(0, 0, this.width, this.height);

    if (shape.trails) {
      const age = now - this.started - 1300;
      pen.globalAlpha = 0.34 * (this.from ? Math.max(0, Math.min(1, age / 800)) : 1);
      pen.strokeStyle = this.wire;
      pen.lineWidth = 1;
      pen.beginPath();
      for (const line of shape.trails.lines) line.forEach(([x, y], n) => (n ? pen.lineTo(x, y) : pen.moveTo(x, y)));
      pen.stroke();
    }

    pen.globalCompositeOperation = 'lighter';
    const lit = this.hover ? this.hover.group : null, flows = shape.trails && !this.calm.matches ? shape.trails.along : null;
    for (let i = 0; i < this.total; i += 1) {
      this.locate(i, now);
      let { r, alpha } = at;
      if (i < shape.size) {
        alpha *= shape.glow;
        if (flows) {
          const behind = ((now * 0.00022 + shape.group[i] * 0.137) % 1.3) - flows[i];
          const pulse = behind > 0 && behind < 0.2 ? 1 - behind / 0.2 : 0;
          alpha *= 0.3 + 0.9 * pulse;
          r *= 1 + pulse * 1.1;
        }
      }
      if (lit !== null && shape.group[i] !== lit) alpha *= 0.22;
      if (alpha < 0.02) continue;
      pen.globalAlpha = Math.min(1, alpha);
      const half = r * HALO;
      pen.drawImage(this.sprites[at.ink], at.x - half, at.y - half, half * 2, half * 2);
    }
  }
}
