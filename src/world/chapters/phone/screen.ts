import { CanvasTexture, SRGBColorSpace } from "three";
import { smoothstep } from "../../../story/progress";
import { createGame, directionTowards, move, type GameState } from "./game";
import {
  BACK,
  GRID,
  hitCell,
  hitTile,
  inside,
  RESET,
  SCREEN,
  TILE_COUNT,
  tileRect,
  uvToCanvas,
  type Rect,
} from "./layout";

export interface ScreenApp {
  title: string;
  thumbnail: string;
  href: string;
}

const C = {
  bg: "#08131a",
  panel: "#0f212d",
  ink: "#dce7ed",
  dim: "#8ea6b4",
  faint: "#4c6574",
  line: "#24414f",
  accent: "#ff9d3a",
};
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

/** Progress window in which the display wipes from code to the home screen. */
export const WIPE = [0.3, 0.42] as const;

type View = "home" | "game";
export type ClickResult = { open: string } | null;

/**
 * The phone's display, drawn into a 2D canvas used as a texture:
 * typing Java code, then a home screen with my apps and a playable puzzle.
 */
export class PhoneScreen {
  readonly texture: CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly images: (HTMLImageElement | null)[];
  private view: View = "home";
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
  interactive(progress: number): boolean {
    return progress >= WIPE[1];
  }

  /** Redraw if anything changed. Call every frame. */
  update(time: number, progress: number): void {
    const wipe = smoothstep(WIPE[0], WIPE[1], progress);
    const typed = this.typedChars(time);
    const caret = Math.floor(time * 2) % 2 === 0;
    const key = wipe >= 1 ? `v:${this.view}` : `c:${typed}:${caret}:${wipe.toFixed(3)}`;
    if (!this.dirty && key === this.lastKey) return;
    this.lastKey = key;
    this.dirty = false;

    const { ctx } = this;
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);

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
      const tile = hitTile(x, y);
      if (tile !== this.hover) {
        this.hover = tile;
        this.dirty = true;
      }
      return tile !== null;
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
      const tile = hitTile(x, y);
      if (tile === null) return null;
      const app = this.apps[tile];
      if (app) return { open: app.href };
      this.view = "game";
      this.hover = null;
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
    this.texture.dispose();
  }

  // --- drawing ---------------------------------------------------------------

  private typedChars(time: number): number {
    const cycle = CODE.length / TYPE_SPEED + HOLD;
    const t = time % cycle;
    return Math.min(CODE.length, Math.floor(t * TYPE_SPEED));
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
      ctx.fillText(app ? "GitHub ↗" : "▶ play", r.x + 14, r.y + r.h - 14);
    }

    ctx.fillStyle = C.faint;
    ctx.font = `400 16px ${MONO}`;
    ctx.fillText("tap a tile", 40, SCREEN.height - 60);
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
