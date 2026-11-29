import { InstancedMesh, Matrix4, Mesh, type Object3D, Vector3 } from "three";

const v = new Vector3();
const m = new Matrix4();

/**
 * Every triangle under `root` in world space (9 floats each), whether the
 * scene is visible or not. Skip a subtree with `userData.noSample = true`.
 */
export function collectTriangles(root: Object3D): Float32Array {
  root.updateWorldMatrix(true, true);
  const chunks: Float32Array[] = [];
  let length = 0;

  const visit = (obj: Object3D) => {
    if (obj.userData.noSample) return;
    if (obj instanceof Mesh) {
      const geo = obj.geometry;
      const pos = geo.getAttribute("position");
      if (pos) {
        const index = geo.getIndex();
        const triCount = index ? index.count / 3 : pos.count / 3;
        const instances = obj instanceof InstancedMesh ? obj.count : 1;
        const out = new Float32Array(triCount * 9 * instances);
        let o = 0;
        for (let inst = 0; inst < instances; inst++) {
          if (obj instanceof InstancedMesh) {
            obj.getMatrixAt(inst, m);
            m.premultiply(obj.matrixWorld);
          } else m.copy(obj.matrixWorld);
          for (let t = 0; t < triCount * 3; t++) {
            v.fromBufferAttribute(pos, index ? index.getX(t) : t).applyMatrix4(m);
            out[o++] = v.x;
            out[o++] = v.y;
            out[o++] = v.z;
          }
        }
        chunks.push(out);
        length += out.length;
      }
    }
    for (const child of obj.children) visit(child);
  };
  visit(root);

  const all = new Float32Array(length);
  let offset = 0;
  for (const c of chunks) {
    all.set(c, offset);
    offset += c.length;
  }
  return all;
}
