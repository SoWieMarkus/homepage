import { CanvasTexture, SRGBColorSpace } from "three";
import { AMBIENT } from "../../ambient";
import { smoothstep } from "../../lib/ease";
import type { SceneId } from "../../scenes";
import { departures } from "./departures";
import { leaderboard } from "./leaderboard";
import { RideClip } from "./rideClip";
import { createGame, directionTowards, move, type GameState } from "./game";
import {
  BACK,
  CODE_BUTTON,
  DOCK_COUNT,
  dockRect,
  GRID,
  hitCell,
  hitDock,
  hitTile,
  inside,
  RESET,
  SCREEN,
  STORE_BUTTON,
  TILE_COUNT,
  tileRect,
  uvToCanvas,
  type Rect,
} from "./layout";

export interface ScreenApp {
  /** Project id, picks what the store view shows. */
  id: string;
  title: string;
  thumbnail: string;
  href: string;
  /** Store listing: tapping the app opens its detail view instead of the code. */
  store?: string;
}

/** The dock: the other scenes of the page, as apps. */
const DOCK: { scene: SceneId; label: string }[] = [
  { scene: "bike", label: "PrioBike" },
  { scene: "twin", label: "Twin" },
  { scene: "cloud", label: "Cortex" },
  { scene: "cv", label: "CV" },
];
const DOCK_HOVER = 100;

const C = {
  bg: "#08131a",
  panel: "#0f212d",
  ink: "#dce7ed",
  dim: "#8ea6b4",
  faint: "#4c6574",
  line: "#24414f",
  accent: "#ff9d3a",
};
const SUCCESS = "#7bd389";
const MONO = '"IBM Plex Mono", ui-monospace, monospace';
const SANS = '"IBM Plex Sans", system-ui, sans-serif';

// Java, typed out line by line. Game logic, of course.
const CODE = `// Pushy Island, 2021
public class Island {

  boolean push(Block block, Dir dir) {
    Tile next = block.pos.step(dir);
    if (!next.isWalkable()) {
      return false;
    }
    block.pos = next;
    return next.isTarget();
  }
}`;
const KEYWORDS = new Set(["public", "class", "boolean", "if", "return", "false", "true", "new"]);
const TYPE_SPEED = 26; // chars per second
const HOLD = 2.5; // seconds the finished code stays before retyping

/** Seconds after the scene starts at which the display wipes from code to the home screen. */
export const WIPE = [3.2, 3.9] as const;

export interface ScreenState {
  /** 0 = code, 1 = home screen (see WIPE). */
  wipe: number;
  /** On the handlebar: the PrioBike app, as recorded on a real ride. */
  ride: boolean;
}

type View = "home" | "game" | "store";
export type ClickResult = { open: string } | { scene: SceneId } | null;

/**
 * The phone's display, drawn into a 2D canvas used as a texture:
 * typing Java code, then a home screen with my apps and a playable puzzle.
 */
export class PhoneScreen {
  readonly texture: CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly images: (HTMLImageElement | null)[];
  private view: View = "home";
  /** App shown in the store view. */
  private detail = 0;
  private game: GameState = createGame();
  private hover: number | null = null;
  private dirty = true;
  private lastKey = "";

  constructor(private readonly apps: ScreenApp[]) {
    const canvas = document.createElement("canvas");
    canvas.width = SCREEN.width;
    canvas.height = SCREEN.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2d canvas unavailable");
    this.ctx = ctx;
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.anisotropy = 8;

    this.images = apps.map((app) => {
      const img = new Image();
      img.addEventListener("load", () => {
        this.dirty = true;
      });
      img.src = app.thumbnail;
      return img;
    });
    void document.fonts?.ready.then(() => {
      this.dirty = true;
    });
  }

  /** True once the display shows something you can click. */
  get interactive(): boolean {
    return this.shown.wipe >= 1 && !this.shown.ride;
  }

  private shown: ScreenState = { wipe: 0, ride: false };
  private readonly ride = new RideClip();

  /** Wipe progress for a scene clock (seconds since the scene started). */
  static wipeAt(sceneTime: number): number {
    return smoothstep(WIPE[0], WIPE[1], sceneTime);
  }

  /** Redraw if anything changed. Call every frame. */
  update(time: number, state: ScreenState): void {
    this.shown = state;
    const { wipe, ride } = state;
    const typed = this.typedChars(time);
    const caret = Math.floor(time * 2) % 2 === 0;
    if (ride) this.ride.tick(time);
    const key = ride
      ? this.ride.ready
        ? `clip:${this.ride.version}`
        : `r:${Math.floor(time * 4)}`
      : wipe >= 1
        ? `v:${this.view}:${this.view === "store" ? Math.floor(time) : ""}`
        : `c:${typed}:${caret}:${wipe.toFixed(3)}`;
    if (!this.dirty && key === this.lastKey) return;
    this.lastKey = key;
    this.dirty = false;

    const { ctx } = this;
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);

    if (ride) {
      // the recording brings its own status bar; the drawn view is the fallback
      if (this.ride.ready) this.ride.draw(ctx, SCREEN.width, SCREEN.height);
      else {
        this.drawRide(time);
        this.drawStatusBar();
      }
      this.texture.needsUpdate = true;
      return;
    }

    if (wipe < 1) this.drawCode(typed, caret);
    if (wipe > 0) {
      // the new view scans in from the top, like the twin transitions
      const edge = wipe * SCREEN.height;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, SCREEN.width, edge);
      ctx.clip();
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, SCREEN.width, edge);
      if (this.view === "game") this.drawGame();
      else if (this.view === "store") this.drawStore(time);
      else this.drawHome();
      ctx.restore();
      if (wipe < 1) {
        ctx.fillStyle = C.accent;
        ctx.fillRect(0, edge - 2, SCREEN.width, 3);
      }
    }
    this.drawStatusBar();
    this.texture.needsUpdate = true;
  }

  /** Pointer moved over the display; returns whether something is clickable. */
  pointer(u: number, v: number): boolean {
    const { x, y } = uvToCanvas(u, v);
    if (this.view === "home") {
      const dock = hitDock(x, y);
      const hit = dock !== null ? DOCK_HOVER + dock : hitTile(x, y);
      if (hit !== this.hover) {
        this.hover = hit;
        this.dirty = true;
      }
      return hit !== null;
    }
    if (this.view === "store") {
      return inside(BACK, x, y) || inside(STORE_BUTTON, x, y) || inside(CODE_BUTTON, x, y);
    }
    return inside(BACK, x, y) || inside(RESET, x, y) || hitCell(x, y) !== null;
  }

  leave(): void {
    if (this.hover !== null) {
      this.hover = null;
      this.dirty = true;
    }
  }

  click(u: number, v: number): ClickResult {
    const { x, y } = uvToCanvas(u, v);
    this.dirty = true;
    if (this.view === "home") {
      const dock = hitDock(x, y);
      const jump = dock !== null ? DOCK[dock] : undefined;
      if (jump) return { scene: jump.scene };
      const tile = hitTile(x, y);
      if (tile === null) return null;
      const app = this.apps[tile];
      this.hover = null;
      if (app?.store) {
        this.view = "store";
        this.detail = tile;
        return null;
      }
      if (app) return { open: app.href };
      this.view = "game";
      return null;
    }
    if (this.view === "store") {
      const app = this.apps[this.detail];
      if (inside(BACK, x, y)) this.view = "home";
      else if (app?.store && inside(STORE_BUTTON, x, y)) return { open: app.store };
      else if (app && inside(CODE_BUTTON, x, y)) return { open: app.href };
      return null;
    }
    if (inside(BACK, x, y)) this.view = "home";
    else if (inside(RESET, x, y)) this.game = createGame();
    else {
      const cell = hitCell(x, y);
      const dir = cell && directionTowards(this.game.player, cell);
      if (dir) this.game = move(this.game, dir);
    }
    return null;
  }

  /** Arrow keys while the puzzle is open. */
  key(dir: "up" | "down" | "left" | "right"): boolean {
    if (this.view !== "game") return false;
    this.game = move(this.game, dir);
    this.dirty = true;
    return true;
  }

  dispose(): void {
    this.ride.dispose();
    this.texture.dispose();
  }

  // --- drawing ---------------------------------------------------------------

  private typedChars(time: number): number {
    const cycle = CODE.length / TYPE_SPEED + HOLD;
    const t = time % cycle;
    return Math.min(CODE.length, Math.floor(t * TYPE_SPEED));
  }

  /** Until the recording plays: next light, time to green and the speed for the green wave. */
  private drawRide(time: number) {
    const { ctx } = this;
    const W = SCREEN.width;
    const CYCLE = 8;
    const GREEN_FROM = 5;
    const t = time % CYCLE;
    const green = t >= GREEN_FROM;
    const secondsLeft = Math.ceil(green ? CYCLE - t : GREEN_FROM - t);

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = C.faint;
    ctx.font = `400 18px ${MONO}`;
    ctx.fillText("priobike · green wave", 40, 110);

    ctx.fillStyle = green ? SUCCESS : C.ink;
    ctx.font = `600 46px ${SANS}`;
    ctx.fillText(green ? "Green" : "Red", 40, 200);
    ctx.fillStyle = C.dim;
    ctx.font = `400 22px ${MONO}`;
    ctx.fillText(green ? `for ${secondsLeft} s` : `green in ${secondsLeft} s`, 40, 240);

    // phase bar: red | green, with "now" marker
    const bar = { x: 40, y: 290, w: W - 80, h: 26 };
    const split = bar.x + (bar.w * GREEN_FROM) / CYCLE;
    ctx.fillStyle = "#3a2420";
    ctx.fillRect(bar.x, bar.y, split - bar.x, bar.h);
    ctx.fillStyle = SUCCESS;
    ctx.fillRect(split, bar.y, bar.x + bar.w - split, bar.h);
    const now = bar.x + (bar.w * t) / CYCLE;
    ctx.fillStyle = C.ink;
    ctx.fillRect(now - 2, bar.y - 10, 4, bar.h + 20);

    // speed advice
    ctx.fillStyle = C.ink;
    ctx.font = `600 120px ${SANS}`;
    ctx.fillText("21", 40, 520);
    ctx.fillStyle = C.dim;
    ctx.font = `400 26px ${MONO}`;
    ctx.fillText("km/h", 200, 520);
    ctx.fillStyle = C.faint;
    ctx.font = `400 20px ${MONO}`;
    ctx.fillText("keep this speed to", 40, 580);
    ctx.fillText("catch the green wave", 40, 610);
  }

  private drawStatusBar() {
    const { ctx } = this;
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, SCREEN.width, 52);
    ctx.font = `400 18px ${MONO}`;
    ctx.fillStyle = C.faint;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText("markus@android", 24, 28);
    ctx.textAlign = "right";
    ctx.fillText("API 21 · 100%", SCREEN.width - 24, 28);
    ctx.textAlign = "left";
    ctx.fillStyle = C.line;
    ctx.fillRect(0, 52, SCREEN.width, 1);
  }

  private drawCode(typed: number, caret: boolean) {
    const { ctx } = this;
    const lineH = 34;
    const x0 = 70;
    let y = 96;
    ctx.textBaseline = "middle";
    ctx.font = `400 19px ${MONO}`;

    const visible = CODE.slice(0, typed);
    const lines = visible.split("\n");
    lines.forEach((line, i) => {
      ctx.fillStyle = C.faint;
      ctx.textAlign = "right";
      ctx.fillText(String(i + 1), 46, y);
      ctx.textAlign = "left";
      let x = x0;
      if (line.trimStart().startsWith("//")) {
        ctx.fillStyle = C.faint;
        ctx.fillText(line, x, y);
        x += ctx.measureText(line).width;
      } else {
        for (const token of line.split(/(\W)/)) {
          if (!token) continue;
          ctx.fillStyle = KEYWORDS.has(token) ? C.accent : /^[A-Z]/.test(token) ? C.ink : C.dim;
          ctx.fillText(token, x, y);
          x += ctx.measureText(token).width;
        }
      }
      if (i === lines.length - 1 && caret) {
        ctx.fillStyle = C.accent;
        ctx.fillRect(x + 2, y - 12, 10, 24);
      }
      y += lineH;
    });
  }

  private drawHome() {
    const { ctx } = this;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillStyle = C.faint;
    ctx.font = `400 18px ${MONO}`;
    ctx.fillText("~/apps", 40, 110);
    ctx.fillStyle = C.ink;
    ctx.font = `600 40px ${SANS}`;
    ctx.fillText("My first apps", 40, 158);

    for (let i = 0; i < TILE_COUNT; i++) {
      const r = tileRect(i);
      const app = this.apps[i];
      const hovered = this.hover === i;
      ctx.fillStyle = C.panel;
      ctx.fillRect(r.x, r.y, r.w, r.h);

      const art: Rect = { x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 70 };
      const img = this.images[i];
      if (app && img?.complete && img.naturalWidth > 0) this.drawCover(img, art);
      else if (!app) this.drawPuzzleIcon(art);

      ctx.strokeStyle = hovered ? C.accent : C.line;
      ctx.lineWidth = hovered ? 3 : 2;
      ctx.strokeRect(r.x, r.y, r.w, r.h);

      ctx.fillStyle = C.ink;
      ctx.font = `600 21px ${SANS}`;
      ctx.fillText(app?.title ?? "Puzzle", r.x + 14, r.y + r.h - 38);
      ctx.fillStyle = hovered ? C.accent : C.dim;
      ctx.font = `400 16px ${MONO}`;
      ctx.fillText(app ? (app.store ? "▸ open" : "GitHub ↗") : "▶ play", r.x + 14, r.y + r.h - 14);
    }

    this.drawDock();
  }

  /** The other scenes as apps, each in its chapter's colour. */
  private drawDock() {
    const { ctx } = this;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = C.faint;
    ctx.font = `400 16px ${MONO}`;
    ctx.fillText("~/next · jump to", 40, 782);
    for (let i = 0; i < DOCK_COUNT; i++) {
      const r = dockRect(i);
      const item = DOCK[i];
      if (!item) continue;
      const color = AMBIENT[item.scene].accent;
      const hovered = this.hover === DOCK_HOVER + i;
      ctx.fillStyle = hovered ? "#14303d" : C.panel;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = hovered ? color : C.line;
      ctx.lineWidth = hovered ? 3 : 2;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      this.dockIcon(item.scene, r.x + r.w / 2, r.y + 44, color);
      ctx.fillStyle = hovered ? color : C.dim;
      ctx.font = `500 15px ${MONO}`;
      ctx.textAlign = "center";
      ctx.fillText(item.label, r.x + r.w / 2, r.y + r.h - 14);
      ctx.textAlign = "left";
    }
    ctx.fillStyle = C.faint;
    ctx.font = `400 16px ${MONO}`;
    ctx.fillText("tap an app", 40, SCREEN.height - 40);
  }

  private dockIcon(scene: SceneId, cx: number, cy: number, color: string) {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (scene === "bike") {
      ctx.arc(cx - 16, cy + 8, 11, 0, Math.PI * 2);
      ctx.moveTo(cx + 27, cy + 8);
      ctx.arc(cx + 16, cy + 8, 11, 0, Math.PI * 2);
      ctx.moveTo(cx - 16, cy + 8);
      ctx.lineTo(cx - 4, cy - 10);
      ctx.lineTo(cx + 10, cy - 10);
      ctx.lineTo(cx + 16, cy + 8);
      ctx.moveTo(cx - 4, cy - 10);
      ctx.lineTo(cx + 1, cy + 8);
      ctx.lineTo(cx + 10, cy - 10);
    } else if (scene === "twin") {
      ctx.moveTo(cx, cy + 22);
      ctx.lineTo(cx, cy - 8);
      for (let k = 0; k < 3; k++) {
        const a = -Math.PI / 2 + (k * Math.PI * 2) / 3;
        ctx.moveTo(cx, cy - 8);
        ctx.lineTo(cx + Math.cos(a) * 17, cy - 8 + Math.sin(a) * 17);
      }
    } else if (scene === "cloud") {
      for (let k = 0; k < 3; k++) ctx.rect(cx - 16, cy - 19 + k * 14, 32, 10);
    } else {
      ctx.arc(cx, cy - 9, 8, 0, Math.PI * 2);
      ctx.moveTo(cx - 15, cy + 20);
      ctx.quadraticCurveTo(cx, cy - 6, cx + 15, cy + 20);
    }
    ctx.stroke();
    ctx.lineCap = "butt";
  }

  /** Store detail: a glimpse of the app and the way to the store. */
  private drawStore(time: number) {
    const { ctx } = this;
    const app = this.apps[this.detail];
    this.button(BACK, "← apps");

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = C.ink;
    ctx.font = `600 38px ${SANS}`;
    ctx.fillText(app?.title ?? "", 40, 196);

    if (app?.id === "dvb") this.drawDepartures(time);
    else if (app?.id === "cotd") this.drawLeaderboard();

    const s = STORE_BUTTON;
    ctx.fillStyle = C.accent;
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = "#1a0f02";
    ctx.font = `600 22px ${SANS}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Get it on Google Play ↗", s.x + s.w / 2, s.y + s.h / 2);
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    this.button(CODE_BUTTON, "code on GitHub ↗");
  }

  /** COTD Leaderboard: the players with the most cup wins. */
  private drawLeaderboard() {
    const { ctx } = this;
    ctx.fillStyle = C.dim;
    ctx.font = `400 18px ${MONO}`;
    ctx.fillText("Cup of the Day · wins", 40, 232);

    const top = 262;
    const rowH = 92;
    const medals = ["#f2c14e", "#c9d2d8", "#c98a4b"];
    leaderboard().forEach((p, i) => {
      const y = top + i * rowH;
      ctx.fillStyle = C.line;
      ctx.fillRect(40, y + rowH - 1, SCREEN.width - 80, 1);
      // rank badge, podium in medal colours
      ctx.fillStyle = medals[i] ?? C.panel;
      ctx.fillRect(40, y + 24, 64, 44);
      ctx.fillStyle = i < medals.length ? "#101418" : C.ink;
      ctx.font = `600 24px ${SANS}`;
      ctx.textAlign = "center";
      ctx.fillText(String(p.rank), 72, y + 55);
      ctx.textAlign = "left";
      ctx.fillStyle = C.ink;
      ctx.font = `500 23px ${SANS}`;
      ctx.fillText(p.player, 124, y + 55);
      ctx.textAlign = "right";
      ctx.fillStyle = i === 0 ? C.accent : C.ink;
      ctx.font = `500 22px ${MONO}`;
      ctx.fillText(`${p.wins}×`, SCREEN.width - 40, y + 55);
      ctx.textAlign = "left";
    });
  }

  /** DVB Fahrplan: a live-ish departure board. */
  private drawDepartures(time: number) {
    const { ctx } = this;
    ctx.fillStyle = C.dim;
    ctx.font = `400 18px ${MONO}`;
    ctx.fillText("Dresden · Hauptbahnhof", 40, 232);

    const top = 262;
    const rowH = 92;
    departures(time).forEach((d, i) => {
      const y = top + i * rowH;
      ctx.fillStyle = C.line;
      ctx.fillRect(40, y + rowH - 1, SCREEN.width - 80, 1);
      // line badge, DVB yellow for trams
      ctx.fillStyle = d.tram ? "#ffcc00" : "#e2e6ea";
      ctx.fillRect(40, y + 24, 64, 44);
      ctx.fillStyle = "#101418";
      ctx.font = `600 24px ${SANS}`;
      ctx.textAlign = "center";
      ctx.fillText(d.line, 72, y + 55);
      ctx.textAlign = "left";
      ctx.fillStyle = C.ink;
      ctx.font = `500 23px ${SANS}`;
      ctx.fillText(d.destination, 124, y + 55);
      ctx.textAlign = "right";
      ctx.fillStyle = d.minutes === 0 ? C.accent : C.ink;
      ctx.font = `500 22px ${MONO}`;
      ctx.fillText(d.minutes === 0 ? "now" : `${d.minutes} min`, SCREEN.width - 40, y + 55);
      ctx.textAlign = "left";
    });
  }

  private drawCover(img: HTMLImageElement, r: Rect) {
    const scale = Math.max(r.w / img.naturalWidth, r.h / img.naturalHeight);
    const sw = r.w / scale;
    const sh = r.h / scale;
    const sx = (img.naturalWidth - sw) / 2;
    const sy = (img.naturalHeight - sh) / 2;
    this.ctx.drawImage(img, sx, sy, sw, sh, r.x, r.y, r.w, r.h);
  }

  private drawPuzzleIcon(r: Rect) {
    const { ctx } = this;
    const n = 4;
    const cell = Math.min(r.w, r.h) / (n + 2);
    const ox = r.x + (r.w - cell * n) / 2;
    const oy = r.y + (r.h - cell * n) / 2;
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      ctx.beginPath();
      ctx.moveTo(ox + i * cell, oy);
      ctx.lineTo(ox + i * cell, oy + n * cell);
      ctx.moveTo(ox, oy + i * cell);
      ctx.lineTo(ox + n * cell, oy + i * cell);
      ctx.stroke();
    }
    ctx.fillStyle = C.ink;
    ctx.fillRect(ox + cell + 6, oy + cell + 6, cell - 12, cell - 12);
    this.diamond(ox + cell * 3.5, oy + cell * 2.5, cell * 0.32, C.accent);
  }

  private drawGame() {
    const { ctx } = this;
    const g = this.game;
    this.button(BACK, "← apps");
    this.button(RESET, "↺ reset");

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = C.ink;
    ctx.font = `600 34px ${SANS}`;
    ctx.fillText("Push the block", 46, 200);
    ctx.fillStyle = C.dim;
    ctx.font = `400 17px ${MONO}`;
    ctx.fillText("onto ◇ · tap or arrow keys", 46, 236);

    const { x: gx, y: gy, cell } = GRID;
    g.grid.forEach((row, y) =>
      row.forEach((c, x) => {
        const px = gx + x * cell;
        const py = gy + y * cell;
        if (c === "wall") {
          ctx.fillStyle = C.line;
          ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
        } else {
          ctx.strokeStyle = "#16303d";
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
          if (c === "target") this.diamond(px + cell / 2, py + cell / 2, cell * 0.28, C.accent);
        }
      }),
    );

    const bx = gx + g.block.x * cell;
    const by = gy + g.block.y * cell;
    ctx.fillStyle = g.solved ? C.accent : C.ink;
    ctx.fillRect(bx + 8, by + 8, cell - 16, cell - 16);

    ctx.fillStyle = C.accent;
    ctx.beginPath();
    ctx.arc(gx + (g.player.x + 0.5) * cell, gy + (g.player.y + 0.5) * cell, cell * 0.26, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = `400 18px ${MONO}`;
    ctx.fillStyle = g.solved ? C.accent : C.faint;
    const status = g.solved ? `solved in ${g.moves} moves ✓` : `moves: ${g.moves}`;
    ctx.fillText(status, 46, gy + GRID.size * cell + 50);
  }

  private button(r: Rect, label: string) {
    const { ctx } = this;
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = C.ink;
    ctx.font = `400 18px ${MONO}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2);
    ctx.textAlign = "left";
  }

  private diamond(cx: number, cy: number, r: number, color: string) {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.stroke();
  }
}
