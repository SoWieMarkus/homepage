/** Screen recording of the PrioBike app, shown on the mounted phone during the ride. */
const SRC = "/images/priobike-ride.webp";
const TYPE = "image/webp";
/** Fallback frame length if the decoder reports none (µs). */
const DEFAULT_DURATION = 80_000;

/**
 * Plays an animated WebP into a canvas, one decoded frame at a time
 * (a 2D canvas only ever draws the first frame of an animated <img>).
 * Loads lazily on the first `tick`; stays empty where ImageDecoder is missing.
 */
export class RideClip {
  /** Bumps whenever a new frame is ready to draw. */
  version = 0;
  private decoder: ImageDecoder | null = null;
  private frame: VideoFrame | null = null;
  private count = 0;
  private index = 0;
  private dueAt = 0;
  private busy = false;
  private started = false;
  private disposed = false;

  get ready(): boolean {
    return this.frame !== null;
  }

  /** Advance to the frame that belongs at `time` (seconds). Call every frame while visible. */
  tick(time: number): void {
    if (!this.started) this.load();
    const decoder = this.decoder;
    if (!decoder || this.busy || (this.frame && time < this.dueAt)) return;
    this.busy = true;
    decoder
      .decode({ frameIndex: this.index })
      .then(({ image }) => {
        if (this.disposed) return image.close();
        this.frame?.close();
        this.frame = image;
        this.dueAt = time + (image.duration ?? DEFAULT_DURATION) / 1e6;
        this.index = (this.index + 1) % this.count;
        this.version++;
      })
      .catch(() => {
        this.index = 0;
      })
      .finally(() => {
        this.busy = false;
      });
  }

  /** Draw the current frame to cover the given rect, cropping the overflow. */
  draw(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    const frame = this.frame;
    if (!frame) return;
    const w = frame.displayWidth;
    const h = frame.displayHeight;
    const scale = Math.max(width / w, height / h);
    const dw = w * scale;
    const dh = h * scale;
    ctx.drawImage(frame, (width - dw) / 2, (height - dh) / 2, dw, dh);
  }

  dispose(): void {
    this.disposed = true;
    this.frame?.close();
    this.frame = null;
    this.decoder?.close();
    this.decoder = null;
  }

  private load(): void {
    this.started = true;
    if (typeof ImageDecoder === "undefined") return;
    void fetch(SRC)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
      .then(async (data) => {
        if (!(await ImageDecoder.isTypeSupported(TYPE)) || this.disposed) return;
        const decoder = new ImageDecoder({ data, type: TYPE });
        await decoder.tracks.ready;
        const track = decoder.tracks.selectedTrack;
        if (this.disposed || !track) return decoder.close();
        this.count = Math.max(1, track.frameCount);
        this.decoder = decoder;
      })
      .catch(() => {
        // keep the drawn fallback view
      });
  }
}
