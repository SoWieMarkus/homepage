import { ExtrudeGeometry, Shape } from "three";
import { toCreasedNormals } from "three-stdlib";

/**
 * A thin slab with rounded corners and softly rounded edges, centred on the
 * origin. Unlike drei's RoundedBox, the corner radius (in the XY plane) and the
 * edge rounding are separate, so a flat body like a phone can have big corners
 * without the edge rounding exceeding half its thickness.
 */
export function slabGeometry(
  width: number,
  height: number,
  depth: number,
  corner: number,
  edge = Math.min(corner, depth / 2) * 0.8,
  segments = 6,
): ExtrudeGeometry {
  const b = Math.min(edge, depth / 2 - 1e-4, corner);
  const w = width - 2 * b;
  const h = height - 2 * b;
  const r = Math.max(1e-4, Math.min(corner - b, w / 2, h / 2));

  const shape = new Shape();
  shape.moveTo(-w / 2 + r, -h / 2);
  shape.lineTo(w / 2 - r, -h / 2);
  shape.absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(w / 2, h / 2 - r);
  shape.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-w / 2 + r, h / 2);
  shape.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-w / 2, -h / 2 + r);
  shape.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5, false);

  const geometry = new ExtrudeGeometry(shape, {
    depth: depth - 2 * b,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: segments,
    curveSegments: segments * 2,
  });
  geometry.center();
  const creased = toCreasedNormals(geometry, 0.4);
  geometry.dispose();
  return creased as ExtrudeGeometry;
}
