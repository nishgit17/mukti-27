// Build original articulated insect and abyssal predator models offline.
// Run with node scripts/sculpt-verse.mjs. Units are metres, +Z is forward.
import * as T from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { writeFile } from "node:fs/promises";
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const scene = new T.Scene(),
  parts = [],
  surface = new T.MeshStandardMaterial({ vertexColors: true });
function save(name) {
  const mesh = new T.Mesh(mergeGeometries(parts.splice(0)), surface);
  mesh.name = name;
  scene.add(mesh);
}
// Loft variable sections around a parallel transported frame. Fine fluting and
// pigmentation follow the growth direction instead of a world-space noise field.
function sculpt(color, path, segments = 12, sides = 9, flat = 1, flutes = 4) {
  const c = new T.Color(color),
    curve = new T.CatmullRomCurve3(
      path.map(([x, y, z]) => new T.Vector3(x, y, z)),
    );
  const g = new T.TubeGeometry(curve, segments, 1, sides, false);
  const { position: p, uv } = g.attributes;
  const colors = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments,
      center = curve.getPointAt(t),
      u = curve.getUtoTmapping(t) * (path.length - 1);
    const k = Math.min(path.length - 2, Math.floor(u)),
      r = T.MathUtils.lerp(path[k][3], path[k + 1][3], u - k);
    for (let j = 0; j <= sides; j++) {
      const a = (2 * Math.PI * j) / sides,
        m = i * (sides + 1) + j;
      const ridges =
        Math.cos(a * flutes + t * 4) + 0.4 * Math.cos(2 * a + t * 13);
      const d =
        Math.max(0.0007, r) *
        (1 + 0.065 * ridges + 0.025 * Math.cos(t * 49 + a * 2));
      const point = center
        .clone()
        .addScaledVector(g.normals[i], -d * Math.cos(a) * flat)
        .addScaledVector(g.binormals[i], d * Math.sin(a));
      p.setXYZ(m, point.x, point.y, point.z);
      uv.setXY(m, j / sides, t * 1.8);
      const shade =
        (0.8 + 0.18 * ridges + 0.08 * Math.sin(t * 31 + a)) *
        (0.61 + 0.39 * Math.sin(Math.PI * t));
      colors.push(shade * c.r, shade * c.g, shade * c.b);
    }
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  parts.push(g);
}
const bone = 0xcbb08c,
  shell = 0x504744,
  ebony = 0x28252a,
  gum = 0x863831,
  vein = 0x913928;
const sides = [-1, 1];
// The predator has a hunched thorax, ventral cartilage and a retracted gut.
sculpt(
  ebony,
  [
    [0, 1, -1, 0],
    [0, 2, -1, 1.25],
    [0, 3.2, -0.65, 1.38],
    [0, 4.5, -0.5, 1.22],
    [0, 6, -0.3, 2.21],
    [0, 7, 0.12, 2.32],
    [0, 7.7, 0.38, 1.2],
    [0, 8, 1, 0],
  ],
  38,
  28,
  0.8,
  9,
);
for (const s of sides) {
  for (let i = 0; i < 10; i++) {
    const h = 2.3 + i * 0.5,
      w = 1.22 + i * 0.135;
    sculpt(
      i % 3 ? 0x776259 : shell,
      [
        [0, h + 0.08, -1.18, 0.06],
        [s * w * 0.65, h + 0.34, -1.22, 0.36],
        [s * w, h + 0.19, 0, 0.28],
        [s * w * 0.74, h - 0.19, 1.12, 0.23],
        [s * 0.4, h - 0.65, 1.32 + i * 0.05, 0],
      ],
      16,
      8,
      0.81,
    );
    sculpt(
      vein,
      [
        [s * 0.33, h - 0.42, 1.03, 0.18],
        [s * w * 0.53, h - 0.09, 1.12, 0.18],
        [s * w * 0.78, h + 0.1, 0.7, 0.08],
      ],
      7,
      6,
    );
  }
  for (let j = 0; j < 10; j++) {
    const a = j * 0.39;
    sculpt(
      j % 2 ? ebony : shell,
      [
        [s * 0.45, 6, -1, 0.38],
        [s * (0.8 + a * 0.39), 7.3, -1.1, 0.44],
        [s * (1 + a), 8.2 + 0.3 * Math.sin(j), -1.7, 0.22],
        [s * (1.1 + a * 1.4), 10 - a * 0.44, -2.5, 0],
      ],
      14,
      9,
      0.63,
    );
  }
  for (let i = 0; i < 6; i++)
    sculpt(
      gum,
      [
        [s * 0.3, 2, -1, 0.21],
        [s * (0.3 + i * 0.19), 1.25, -0.3, 0.123],
        [s * (0.5 + i * 0.2), 0.62, 0.41 * Math.cos(i), 0.076],
        [s * (1.5 + i * 0.4), 0.025, Math.sin(i) * 2, 0],
      ],
      12,
      6,
    );
}
save("Ribcage");
// Skull and articulated lower mandible. Nested rows of crooked enamel.
sculpt(
  ebony,
  [
    [0, 0, -2.3, 0],
    [0, 0.13, -0.8, 1.17],
    [0, 0.11, 0.14, 1.32],
    [0, 0.03, 0.94, 1.11],
    [0, 0.02, 1.29, 0],
  ],
  26,
  22,
  1,
  8,
);
for (const s of sides) {
  sculpt(
    0x99816a,
    [
      [s * 0.12, 0.06, 1.27, 0],
      [s * 0.65, 0.72, 1.03, 0.3],
      [s * 1.21, 0.36, 0.51, 0.54],
      [s * 1.38, 0.73, -0.49, 0.31],
      [s * 1.19, 1.44, -1.31, 0],
    ],
    18,
    11,
  );
  for (let k = 0; k < 4; k++)
    sculpt(
      shell,
      [
        [s * (0.18 + k * 0.17), 0.52, 1.18, 0.12],
        [s * (0.24 + k * 0.23), 1.13, 0.28, 0.24],
        [s * (0.4 + k * 0.29), 1.35, -0.87, 0.15],
        [s * (0.7 + k * 0.28), 1.96, -1.4, 0],
      ],
      16,
      7,
    );
}
for (let j = 0; j < 2; j++) {
  const y = j ? -1 : 1;
  for (const s of sides) {
    sculpt(
      gum,
      [
        [0, y * 1.02, 1.17, 0.21],
        [s * 0.76, y * 0.84, 1.23, 0.24],
        [s * 1.06, 0, 1.14, 0.15],
      ],
      13,
      9,
    );
    for (let i = 0; i < 11; i++) {
      const a = (i + 0.5) * 0.137,
        x = s * Math.sin(a),
        h = Math.cos(a) * y,
        l = 0.39 + 0.36 * Math.sin(i * 12 + s) ** 2;
      sculpt(
        bone,
        [
          [x, h, 1.26, 0.109],
          [x * 0.93, h * 0.9, 1.48, 0.081],
          [x * (1 - l), h * (1 - l), 1.56 + Math.sin(i) * 0.093, 0],
        ],
        7,
        6,
      );
    }
    sculpt(
      0x937957,
      [
        [s * 1.12, 0.04, 0.55, 0.26],
        [s * 1.39, y * 0.55, 1.39, 0.23],
        [s * 1.1, y * 0.87, 1.96, 0.16],
        [s * 0.68, y * 0.58, 2.26, 0],
      ],
      14,
      9,
    );
  }
  save(j ? "Jaw" : "Skull");
}
for (const s of sides) {
  for (let i = 0; i < 4; i++)
    sculpt(
      bone,
      [
        [s * 0.86, 0.44 - i * 0.32, 0.23, 0.24],
        [s * 1.57, 0.27 - i * 0.34, 0.78, 0.23],
        [s * (2.12 + 0.19 * i), 0.95 - i * 0.64, 0.88, 0.13],
        [s * 2.35, 1.76 - i * 0.92, 0.71, 0],
      ],
      14,
      8,
    );
}
save("Antlers");
for (const s of sides)
  for (let i = 0; i < 12; i++) {
    const a = i * 0.26;
    sculpt(
      i % 3 ? 0x695958 : gum,
      [
        [s * 0.7, 0.4, 0.1, 0.3],
        [s * 1.34, 0.55, 0.3, 0.32],
        [s * (1.6 + Math.sin(a) * 1.51), 2.4 * Math.cos(a), -0.33, 0.23],
        [s * (1.9 + Math.sin(a) * 2), 3 * Math.cos(a), -1.7, 0],
      ],
      14,
      8,
      0.45,
    );
  }
save("Frill");
sculpt(
  shell,
  [
    [0, 0, 0, 0.49],
    [0.8, 0.45, 0, 1.02],
    [1.75, 1, -0.66, 0.66],
    [2.45, 0.2, -1, 0.43],
    [2.88, -1.19, -0.67, 0.24],
  ],
  22,
  14,
);
for (let i = 0; i < 6; i++)
  sculpt(
    i % 2 ? ebony : 0x998171,
    [
      [0.3 + i * 0.28, 0, -0.2, 0.14],
      [0.8 + i * 0.27, 1, -0.15, 0.36],
      [1 + i * 0.4, 1.56, -0.43, 0.17],
      [1.28 + i * 0.51, 2.2, -0.92, 0],
    ],
    10,
    8,
  );
save("Humerus");
sculpt(
  ebony,
  [
    [0, 0, 0, 0.32],
    [0.44, -0.7, 0.47, 0.72],
    [0.19, -1.45, 0.99, 0.45],
    [-0.42, -2.21, 1.61, 0.52],
    [-0.7, -2.5, 1.8, 0],
  ],
  18,
  12,
);
for (let i = 0; i < 5; i++)
  sculpt(
    0xae9073,
    [
      [-0.26, -1.79, 1.27, 0.21],
      [-1 + i * 0.36, -2.18, 1.69, 0.23],
      [-1.61 + i * 0.43, -3.17, 2.47, 0.14],
      [-1.52 + i * 0.35, -4.03, 2.1, 0],
    ],
    12,
    7,
  );
save("Talons");
sculpt(
  shell,
  [
    [0, 0, 0, 0.36],
    [1.28, 1.34, 0.11, 0.63],
    [2.64, 1.48, 0.07, 0.47],
    [3.05, 0.28, 0.47, 0.29],
    [3.62, -2.33, 1.4, 0.13],
    [3.45, -2.61, 1.73, 0],
  ],
  22,
  10,
);
sculpt(
  bone,
  [
    [1.33, 1.21, 0, 0.25],
    [2.86, 1.84, 0.11, 0.23],
    [3.92, 1.78, 0.09, 0],
  ],
  10,
  7,
);
save("Tarsus");

sculpt(
  0x71594c,
  [
    [0, 0.06, -1.13, 0],
    [0, 0.13, -0.61, 0.47],
    [0, 0, -0.08, 0.31],
    [0, 0.04, 0.39, 0.45],
    [0, -0.08, 0.81, 0.22],
    [0, -0.14, 0.86, 0],
  ],
  17,
  12,
  0.87,
);
for (const s of sides) {
  for (let i = 0; i < 6; i++) {
    const z = -0.84 + i * 0.245;
    sculpt(
      0xb8a187,
      [
        [0, 0.36, z, 0.041],
        [s * 0.29, 0.29, z, 0.094],
        [s * 0.42, 0.06, z + 0.09, 0.066],
        [s * 0.26, -0.21, z + 0.13, 0],
      ],
      7,
      5,
    );
  }
  sculpt(
    bone,
    [
      [s * 0.23, 0, 0.64, 0.13],
      [s * 0.35, -0.09, 0.91, 0.096],
      [s * 0.27, -0.26, 1.25, 0.04],
      [s * 0.071, -0.32, 1.32, 0],
    ],
    10,
    6,
  );
  sculpt(
    ebony,
    [
      [s * 0.22, 0.12, 0.46, 0.08],
      [s * 0.31, 0.39, 0.84, 0.043],
      [s * 0.46, 0.54, 1.15, 0],
    ],
    7,
    5,
  );
}
save("Brood");
sculpt(
  0x897369,
  [
    [0, 0, 0, 0.09],
    [0.39, 0.23, 0, 0.128],
    [0.75, 0.45, 0.04, 0.065],
    [0.94, 0.18, 0.24, 0.07],
    [1.22, -0.55, 0.38, 0.037],
    [1.33, -0.65, 0.46, 0],
  ],
  10,
  6,
);
save("Leg");
for (let i = 0; i < 4; i++)
  sculpt(
    0xc8ae8e,
    [
      [0, 0, 0, 0.094],
      [0.63, 0.25, -0.11 * i, 0.17],
      [1.1, 0.21, -0.25 * i, 0.12],
      [1.63, 0.12, -0.32 * i, 0],
    ],
    9,
    6,
    0.22,
  );
save("Wing");
for (const s of sides)
  for (let i = 0; i < 4; i++)
    sculpt(
      0xb5a68d,
      [
        [s * 0.08, 0.12, 0.47 - i * 0.31, 0.12],
        [s * 0.39, 0.21, 0.4 - i * 0.31, 0.23],
        [s * 0.54, 0.54, 0.18 - i * 0.32, 0],
      ],
      7,
      6,
    );
save("Shell");
const glb = await new GLTFExporter().parseAsync(scene, { binary: true });
await writeFile("public/verse/abyss.glb", new Uint8Array(glb));
