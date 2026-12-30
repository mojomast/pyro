import * as THREE from 'three/webgpu';

const PI = Math.PI, H = PI / 2, TAU = PI * 2;
const { sin, cos, abs, min, max } = Math;
const sides = [-1, 1];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const white = 0xffffff, iron = 0x353943, dark = 0x1b1c22, steel = 0xbfc3c1;
const brass = 0xe4b464, cream = 0xffedc4;

function randomSource(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// Artwork is drawn in 256-unit squares. A tile can be reused with different
// vertex tints; luminous tiles have their own light output independent of tint.
function rect(c, color, x = 0, y = 0, w = 256, h = 256) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function line(c, color, width, ...pts) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.stroke();
}
function label(c, s, x, y, w, h, color, font = '900 100px Arial') {
  c.save();
  c.font = font;
  c.textBaseline = 'alphabetic';
  c.translate(x, y);
  c.scale(w / c.measureText(s).width, h / 72);
  c.fillStyle = color;
  c.fillText(s, 0, 0);
  c.restore();
}
function stripes(c) {
  rect(c, '#ffb829');
  for (let x = -96; x < 300; x += 64) line(c, '#191e23', 31, x, 276, x + 89, -20);
}
function vents(c) {
  for (let y = 12; y < 250; y += 18) {
    rect(c, '#565456', 8, y, 240, 10);
    rect(c, '#212025', 9, y, 238, 7);
    rect(c, '#fff', 9, y + 10, 238, 2);
  }
}

function atlas(seed) {
  const random = randomSource(seed + 73);
  const tiles = new Map();
  const canvas = (size, willReadFrequently = false) => {
    if (typeof document === 'undefined' && typeof OffscreenCanvas === 'undefined') return;
    const el = typeof document === 'undefined' ? new OffscreenCanvas(size, size) : document.createElement('canvas');
    el.width = el.height = size;
    return el.getContext('2d', { willReadFrequently });
  };
  const base = canvas(1024, true), pbr = canvas(128);
  let light;
  function tile(key, rough, metal, paint, glow, wear = 1) {
    const id = tiles.size;
    if (id >= 16) throw new Error('Target texture atlas full');
    const col = id % 4, row = id >> 2;
    tiles.set(key, [col, row]);
    if (!base) return;
    rect(pbr, `rgb(0,${Math.round(255 * rough)},${Math.round(255 * metal)})`, col * 32, row * 32, 32, 32);
    const x = col * 256, y = row * 256;
    const c = base;
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.rect(0, 0, 256, 256);
    c.clip();
    rect(c, '#efeeeb');
    if (paint) paint(c, random);
    if (wear) {
      for (let i = 0; i < 380 * wear; i++) {
        const u = random() * 256, v = random() * 256;
        line(c, random() < .48 ? '#45251430' : '#ffffff54', .3 + random() * 1.4,
          u, v, u + random() ** 6 * 27, v + random() * 3);
      }
      for (let j = 0; j < 4; j++) {
        c.translate(256, 0);
        c.rotate(H);
        const fade = c.createLinearGradient(0, 0, 0, 23);
        fade.addColorStop(0, `rgba(36,19,16,${.24 * wear})`);
        fade.addColorStop(1, 'rgba(30,18,12,0)');
        rect(c, fade, 0, 0, 256, 23);
        for (let i = 0; i < 55 * wear; i++)
          rect(c, '#fff8dc70', random() * 255, 3 + random() ** 3 * 9, random() * 9, random() * 2.5);
      }
    }
    c.restore();
    const pixels = c.getImageData(x, y, 256, 256);
    const data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const noise = (random() - .55) * (4 + 33 * wear);
      data[i] += noise;
      data[i + 1] += noise;
      data[i + 2] += noise;
    }
    c.putImageData(pixels, x, y);
    if (glow) {
      if (!light) {
        light = canvas(1024);
        rect(light, '#000', 0, 0, 1024, 1024);
      }
      if (typeof glow === 'string') rect(light, glow, x, y, 256, 256);
      else {
        light.globalAlpha = glow;
        light.drawImage(c.canvas, x, y, 256, 256, x, y, 256, 256);
        light.globalAlpha = 1;
      }
    }
  }
  const texture = (c, color = true) => {
    if (!c) return null;
    const tex = new THREE.CanvasTexture(c.canvas);
    if (color) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };
  function material() {
    const packed = texture(pbr, false);
    return new THREE.MeshStandardNodeMaterial({
      vertexColors: true, map: texture(base), metalness: packed ? 1 : .22, roughness: packed ? 1 : .68,
      roughnessMap: packed, metalnessMap: packed,
      emissiveMap: texture(light), emissive: light ? white : 0, emissiveIntensity: 1.45
    });
  }
  tile('paint', .55, .18);
  tile('alloy', .36, .69, (c, r) => {
    for (let i = 0; i < 250; i++) rect(c, '#443f3810', r() * 90, r() * 256, r() * 256, 1);
  }, null, 1.3);
  tile('matte', .9, .01);
  return { tile, tiles, material };
}

function wood(c, r) {
  for (let i = 0; i < 320; i++) {
    const y = r() * 270 - 7, k = r() * 4;
    c.beginPath();
    c.moveTo(0, y);
    c.bezierCurveTo(85, y + k, 126, y - 9, 265, y + k);
    c.strokeStyle = i % 4 ? '#6a36152a' : '#fef5d17a';
    c.lineWidth = r() ** 4 * 5 + .3;
    c.stroke();
  }
}

// Project a subdivided box onto the rounded edges of a smaller cuboid.
// Reproject UVs so a bevel never consumes the face art or stretches its border.
function bevel(w, h, d, radius, steps = 1) {
  if (!radius) return new THREE.BoxGeometry(w, h, d);
  const r = min(radius, w * .499, h * .499, d * .499);
  const n = steps * 2 + 1;
  const g = new THREE.BoxGeometry(2, 2, 2, n, n, n);
  const { position: p, normal: a, uv } = g.attributes;
  const v = V(), b = V(w / 2 - r, h / 2 - r, d / 2 - r), sign = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    sign.set(Math.sign(v.x), Math.sign(v.y), Math.sign(v.z));
    v.addScaledVector(sign, -1 / n).normalize();
    const x = b.x * sign.x + r * v.x, y = b.y * sign.y + r * v.y, z = b.z * sign.z + r * v.z;
    const u = a.getX(i) ? -a.getX(i) * z / d : (a.getZ(i) || 1) * x / w;
    uv.setXY(i, .5 + u, .5 + (a.getY(i) ? -a.getY(i) * z / d : y / h));
    p.setXYZ(i, x, y, z);
    a.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

// Bake all fittings, trim, decals and fasteners into the indexed geometry of
// their breakable part. Transforms below are local to the current assembly.
function workshop(index, add) {
  const { tile, tiles, material } = atlas(index);
  const parts = [];
  const bounds = new THREE.Box3();
  // Broaden the tall cabinets for the three-quarter gameplay camera.
  const proportions = index === 5 ? V(1.13, 1, 1.17) : index === 6 ? V(1.22, 1, 1.15) : V(1, 1, 1);
  const luminous = new Set();
  let positions, normals, colors, uvs, indices, frame, lit;
  const transform = (x, y, z, angles = []) =>
    new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...angles)).setPosition(x, y, z);
  function at(x, y, z, angles, draw) {
    const prev = frame;
    frame = prev.clone().multiply(transform(x, y, z, angles));
    draw();
    frame = prev;
  }
  function piece(kind, x, y, z, draw, angles, opacity = 1) {
    positions = []; normals = []; colors = []; uvs = []; indices = [];
    lit = false;
    frame = transform(x, y, z, angles);
    draw();
    const g = new THREE.BufferGeometry();
    for (const [name, data, size] of [['position', positions, 3], ['normal', normals, 3], ['color', colors, 3], ['uv', uvs, 2]])
      g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
    g.setIndex(indices);
    g.scale(proportions.x, proportions.y, proportions.z);
    g.computeBoundingBox();
    bounds.union(g.boundingBox);
    const center = g.boundingBox.getCenter(V());
    g.translate(-center.x, -center.y, -center.z);
    parts.push({ kind, g, center, lit, opacity });
  }
  function put(g, x, y, z, tint, surface = 'paint', angles) {
    const [col, row] = tiles.get(surface);
    if (luminous.has(surface)) lit = true;
    const offset = positions.length / 3;
    const color = new THREE.Color(tint);
    g.applyMatrix4(frame.clone().multiply(transform(x, y, z, angles)));
    const { position, normal, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      positions.push(position.getX(i), position.getY(i), position.getZ(i));
      normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      colors.push(color.r, color.g, color.b);
      // Spheres extend pole UVs past the seam; keep them inside their tile.
      const u = min(1, max(0, uv.getX(i))), v = min(1, max(0, uv.getY(i)));
      uvs.push((col + .02 + .96 * u) / 4, (3 - row + .02 + .96 * v) / 4);
    }
    if (g.index) for (const i of g.index.array) indices.push(offset + i);
    else for (let i = 0; i < position.count; i++) indices.push(offset + i);
  }
  const box = (x, y, z, w, h, d, color, r, tex, rot, steps) =>
    put(bevel(w, h, d, r, steps), x, y, z, color, tex, rot);
  const face = (x, y, z, w, h, tex, rot, color = white) =>
    put(new THREE.PlaneGeometry(w, h), x, y, z, color, tex, rot);
  const cyl = (x, y, z, r, h, color, tex, rot, n = 20, bottom = r) =>
    put(new THREE.CylinderGeometry(r, bottom, h, n), x, y, z, color, tex, rot);
  const ring = (x, y, z, r, tube, color, tex, rot, n = 28) =>
    put(new THREE.TorusGeometry(r, tube, 6, n), x, y, z, color, tex, rot);
  const ball = (x, y, z, w, h, d, color, tex) =>
    put(new THREE.SphereGeometry(1, 12, 8).scale(w, h, d), x, y, z, color, tex);
  function pipe(points, radius, color, tex, closed = false) {
    const path = new THREE.CatmullRomCurve3(points.map(p => V(...p)), closed);
    put(new THREE.TubeGeometry(path, points.length * 3, radius, 6, closed), 0, 0, 0, color, tex);
  }
  function finish() {
    const mat = material();
    const origin = bounds.getCenter(V());
    origin.y = bounds.min.y;
    const unlit = mat.clone();
    unlit.emissiveMap = null;
    unlit.emissive.set(0);
    for (const { kind, g, center, lit, opacity } of parts) {
      const mesh = new THREE.Mesh(g, lit ? mat : unlit);
      if (opacity < 1) {
        mesh.material = mesh.material.clone();
        Object.assign(mesh.material, { transparent: true, opacity, depthWrite: false });
      }
      mesh.position.copy(center).sub(origin);
      mesh.castShadow = mesh.receiveShadow = true;
      add(mesh, kind);
    }
    return origin;
  }
  function surface(key, rough, metal, paint, glow, wear) {
    if (glow) luminous.add(key);
    tile(key, rough, metal, paint, glow, wear);
  }
  return { piece, at, tile: surface, put, box, face, cyl, ring, ball, pipe, finish };
}

function archives({ piece, box, cyl, face, tile }) {
  tile('wood', .83, 0, wood);
  tile('kraft', .93, 0, (c, r) => {
    for (let i = 0; i < 256; i += 4) rect(c, '#65341e10', i, 0, 1, 256);
    for (let i = 0; i < 28; i++) {
      const x = r() * 256;
      line(c, '#76523a38', 1, x, 0, x + 2, r() ** 4 * 140, x + 7, 0);
    }
  }, null, 1.8);
  tile('file', .9, 0, (c, r) => {
    rect(c, '#fff4cd');
    rect(c, '#9b3821', 0, 12, 256, 60);
    label(c, 'ARCHIVE', 18, 60, 218, 36, '#fff5d7');
    label(c, 'BX / 048', 18, 127, 152, 37, '#302624');
    for (let i = 17; i < 238; i += 4 + r() * 4) rect(c, '#292322', i, 160, 1 + r() * 4, 66);
  });
  tile('stamp', .95, 0, c => {
    rect(c, '#d6b37a');
    label(c, '↑↑', 44, 154, 168, 115, '#482b1d');
    label(c, 'THIS SIDE UP', 24, 217, 208, 39, '#482b1d');
  });
  tile('pages', .91, 0, (c, r) => {
    for (let i = 0; i < 128; i++) rect(c, '#723f2242', 0, r() * 256, 256, 1.5);
  });
  for (const x of [-1.34, 0, 1.34]) piece('wood', x, .09, 0, () =>
    box(0, 0, 0, .26, .18, 2.44, 0x9c693d, .018, 'wood'));
  for (let i = -2; i <= 2; i++) piece('wood', 0, .235, i * .51, () => {
    box(0, 0, 0, 3.52, .11, .46, i % 2 ? 0xd39556 : 0xbc804d, .016, 'wood');
    for (const s of sides) for (const t of sides) cyl(s * 1.34, .055, t * .14, .027, .009, iron, 'alloy', undefined, 8);
  });
  const cartons = [0xdb9d58, 0xc18349, 0xe8b679, 0xaf7647, 0xc79763];
  function carton(x, floor, z, w, h, d, i, yaw) {
    const color = cartons[i % 5];
    piece('paper', x, floor + h / 2, z, () => {
      box(0, -.028, 0, w, h - .056, d, color, .026, 'kraft');
      box(0, h / 2 - .055, 0, w + .024, .11, d + .022, color, .016, 'kraft');
      box(0, h / 2 + .004, 0, .18, .007, d + .023, 0xd29245);
      box(0, h / 2 + .009, 0, .009, .004, d, 0x82522b);
      box(0, h / 2 - .143, d / 2 + .014, .18, .285, .009, 0xbf783a);
      face(-w * .223, -.045, d / 2 + .006, .42, .265, i % 3 === 2 ? 'stamp' : 'file', [0, 0, .04 * (i % 4 - 1)]);
      face(w / 2 + .005, -.117, -.2, .27, .24, i % 2 ? 'file' : 'stamp', [0, H]);
      for (const s of sides) {
        box(s * w / 2, h / 2 - .218, 0, .01, .077, .305, 0x453125, .004);
        if (i % 2) {
          const dx = s * w * .378;
          box(dx, .004, 0, .045, h + .009, d + .038, 0x4a5853, .005, 'matte');
          box(dx, -.113, d / 2 + .022, .06, .115, .012, steel, 0, 'alloy');
        }
      }
    }, [0, yaw]);
  }
  for (const s of sides) for (const t of sides)
    carton(.812 * s, .29, .6 * t, 1.56, .845, 1.13, 3 + s + 2 * t, .012 * s * t);
  carton(-.82, 1.135, .59, 1.47, .86, 1.08, 3, -.068);
  carton(-.79, 1.135, -.59, 1.47, .86, 1.1, 2, .023);
  carton(.78, 1.135, -.62, 1.54, .86, 1.08, 5, -.03);
  carton(-.57, 1.995, .24, 1.61, .95, 1.31, 1, -.14);
  const covers = [0x863832, 0x335262, 0x586044, 0x6d3026, 0x2c4445];
  function books(x, floor, z, count, phase) {
    for (let i = 0; i < count; i++) {
      const w = 1.13 + .12 * sin(i * 7 + phase), d = .83 + .07 * cos(i * 4);
      const color = covers[(i + phase) % covers.length];
      piece('paper', x + .052 * sin(i * 5), floor + .095 + i * .19, z, () => {
        box(0, 0, 0, w - .047, .154, d - .047, 0xecd9ac, .009, 'pages');
        for (const s of sides) {
          box(0, s * .085, 0, w, .02, d, color, .008, 'matte');
          box(s * w * .39, 0, d / 2, .029, .153, .052, brass, .01);
          box(s * w * .25, 0, 0, .026, .195, d + .061, 0xccac79, .008, 'matte');
        }
        box(0, 0, d / 2 - .017, w, .182, .078, color, .039, 'matte');
        box(0, 0, d / 2 + .024, .32, .069, .007, brass);
      }, [0, .07 * sin(i + phase) + phase * .037]);
    }
  }
  books(.79, 1.135, .548, 5, 0);
  books(.89, 1.995, -.5, 4, 3);
  books(-.59, 2.945, .21, 2, 4);
}

function armchair({ piece, tile, at, box, cyl, put, pipe, ball, ring }) {
  const wine = 0xb13f35, shadow = 0x76231f, welt = 0xdf8751, walnut = 0x633720;
  tile('wood', .46, 0, wood);
  tile('velvet', .84, 0, (c, r) => {
    for (let i = 0; i < 256; i += 3) {
      line(c, '#71352e23', .9, i, 0, i, 256);
      line(c, '#4c2d251c', .8, 0, i, 256, i);
    }
    for (let i = 0; i < 190; i++) {
      const x = r() * 256;
      line(c, '#671a1215', r() * 2, x, 0, 128 + (x - 128) * .85, r() ** 3 * 60);
    }
  }, null, .78);
  for (const s of sides) for (const t of sides) piece('wood', s * 1.23, 0, t * 1.05, () => {
    cyl(0, .175, 0, .167, .33, walnut, 'wood', undefined, 12, .095);
    cyl(0, .031, 0, .108, .062, brass, 'alloy');
    ball(0, .238, 0, .187, .105, .187, walnut, 'wood');
  });
  piece('wood', 0, .38, 0, () => {
    box(0, 0, 0, 3.15, .143, 2.55, walnut, .069, 'wood', undefined, 2);
    box(0, .045, 0, 3.13, .028, 2.56, brass, .01, 'alloy');
  });
  piece('fabric', 0, .64, 0, () => {
    box(0, 0, 0, 3.21, .44, 2.62, shadow, .14, 'velvet', undefined, 2);
    for (let i = -12; i <= 12; i++) ball(i * .119, -.063, 1.31, .023, .023, .016, brass, 'alloy');
  });
  function seam(x, z, y) {
    const path = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j <= 3; j++) {
      const a = i * H + j * H / 3;
      path.push([(i === 0 || i === 3 ? 1 : -1) * (x - .16) + .16 * cos(a), y,
        (i < 2 ? 1 : -1) * (z - .16) + .16 * sin(a)]);
    }
    pipe(path, .014, welt, 'velvet', true);
  }
  piece('fabric', 0, 1.064, .32, () => {
    box(0, 0, 0, 2.1, .53, 2.13, 0xc24e37, .236, 'velvet', undefined, 4);
    seam(1.046, 1.059, .037);
  });
  piece('fabric', 0, 1.86, -1.01, () => {
    box(0, 0, 0, 2.83, 2.36, .54, shadow, .26, 'velvet', undefined, 3);
    at(0, .02, .095, [H], () => seam(1.399, 1.17, 0));
  }, [-.123]);
  // Continuous stuffed back with diamond-shaped depressions around the buttons.
  piece('fabric', 0, 2.09, -.66, () => {
    box(0, 0, -.109, 2.31, 1.77, .41, wine, .199, 'velvet', undefined, 3);
    const cloth = new THREE.PlaneGeometry(2.15, 1.62, 64, 48);
    const p = cloth.attributes.position;
    const buttons = [];
    for (let j = -1; j <= 1; j++) for (let i = 0; i < (j ? 4 : 3); i++) {
      const x = (i - (j ? 1.5 : 1)) * .48, y = .43 * j;
      buttons.push([x, y]);
      ball(x, y, .11, .05, .05, .034, 0x6d211b, 'velvet');
    }
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      let h = .237 - .176 * max(abs(x / 1.075), abs(y / .81)) ** 10;
      for (const [bx, by] of buttons) {
        const dx = x - bx, dy = y - by;
        h -= Math.exp(-37 * (dx * dx + dy * dy)) * (.119 + .032 * Math.exp(-42 * abs(abs(dx) - abs(dy))));
      }
      p.setZ(i, h);
    }
    cloth.computeVertexNormals();
    put(cloth, 0, 0, 0, wine, 'velvet');
    at(0, 0, .074, [H], () => seam(1.096, .826, 0));
  }, [-.123]);
  for (const s of sides) {
    piece('fabric', 1.32 * s, 1.223, .064, () => {
      box(0, 0, 0, .574, 1.26, 2.47, shadow, .214, 'velvet', undefined, 3);
      box(0, -.026, 1.15, .477, 1.01, .34, wine, .162, 'velvet', undefined, 2);
      for (let i = 0; i < 7; i++) for (const t of sides)
        ball(t * .149, -.382 + .104 * i, 1.307, .023, .023, .022, brass, 'alloy');
    });
    piece('fabric', 1.38 * s, 1.762, .109, () => {
      box(0, 0, 0, .771, .731, 2.509, wine, .36, 'velvet', undefined, 4);
      pipe([[s * .382, 0, -.83], [s * .385, 0, .1], [s * .382, 0, .92]], .014, welt);
    });
    piece('fabric', 1.38 * s, 1.762, 1.254, () => {
      ball(0, 0, 0, .377, .367, .164, wine, 'velvet');
      ring(0, 0, .08, .319, .017, welt);
      for (let i = 0; i < 16; i++) ball(.272 * cos(i * PI / 8), .272 * sin(i * PI / 8), .114, .023, .023, .02, brass, 'alloy');
      ball(0, 0, .158, .069, .069, .033, shadow, 'velvet');
    });
    piece('fabric', s * 1.166, 2.41, -.74, () =>
      box(0, 0, 0, .56, 1.29, .92, wine, .278, 'velvet', undefined, 4), [-.235, 0, s * .093]);
  }
  piece('fabric', 0, 2.93, -.942, () => {
    box(0, 0, 0, 2.51, .447, .605, wine, .217, 'velvet', undefined, 3);
    pipe([[-1.06, .018, .296], [0, .019, .305], [1.06, .018, .296]], .015, welt);
  });
}

function raceShop({ piece, tile, box, cyl, put, at, ring }) {
  tile('slick', .79, .04, (c, r) => {
    rect(c, '#414047');
    for (let i = 0; i < 430; i++) rect(c, '#cecac311', r() * 256, r() * 256, r() * 80, r() * 4);
    for (let y = 0; y < 256; y += 64) {
      rect(c, '#141418', 0, y + 26, 256, 10);
      rect(c, '#77757a', 0, y + 36, 256, 2);
    }
    for (let i = -1; i <= 5; i++) {
      const x = i * 49;
      line(c, '#101116', 6, x, 0, x + 18, 32, x + 26, 97, x + 54, 119);
      line(c, '#101116', 6, x + 19, 256, x + 38, 222, x + 43, 163, x + 71, 141);
    }
  }, null, .4);
  tile('letters', .76, 0, c => {
    rect(c, '#37363b');
    c.translate(128, 128);
    for (let j = 0; j < 2; j++) {
      const text = j ? 'RACING' : 'APEX';
      for (let i = 0; i < text.length; i++) {
        c.save();
        c.rotate((i - (text.length - 1) / 2) * .221);
        label(c, text[i], -10, -89, 19, 20, '#ffdc60', 'italic 900 100px Arial');
        c.restore();
      }
      c.rotate(PI);
    }
  }, null, .38);
  // The same spindle can be stacked flat or stood on the tread.
  function wheel(x, y, z, rot, index) {
    const rim = index % 3 ? steel : 0xe8b76b;
    piece('rubber', x, y, z, () => {
      const points = [[.45,-.261],[.5,-.291],[.676,-.298],[.745,-.277],[.79,-.21],
        [.79,.21],[.745,.277],[.676,.298],[.5,.291],[.45,.261],[.45,-.261]];
      put(new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), 48), 0, 0, 0, 0x38383d, 'matte');
      for (let j = 0; j < 8; j++) {
        put(new THREE.CylinderGeometry(.794, .794, .43, 6, 1, true, j * PI / 4, PI / 4), 0, 0, 0, white, 'slick');
      }
      for (const s of sides) {
        ring(0, s * .276, 0, .74, .009, 0x51505a, 'matte', [H], 40);
        ring(0, s * .241, 0, .765, .011, index % 3 === 1 ? 0xff6436 : 0xffc338, 'paint', [H], 40);
      }
      put(new THREE.RingGeometry(.509, .686, 48), 0, .301, 0, white, 'letters', [-H]);
    }, rot);
    piece('metal', x, y, z, () => {
      const barrel = [[.39,-.239],[.469,-.239],[.469,.17],[.406,.209],[.39,-.239]];
      put(new THREE.LatheGeometry(barrel.map(p => new THREE.Vector2(...p)), 40), 0, 0, 0, iron, 'alloy');
      cyl(0, .216, 0, .148, .122, rim, 'alloy');
      cyl(0, .278, 0, .066, .027, dark, 'paint', undefined, 8);
      ring(0, .223, 0, .443, .044, rim, 'alloy', [H], 36);
      ring(0, .173, 0, .364, .02, 0x777674, 'alloy', [H]);
      for (let j = 0; j < 5; j++) at(0, 0, 0, [0, TAU * j / 5], () => {
        box(0, .22, .29, .112, .071, .32, rim, .018, 'alloy', [-.05, .17]);
        cyl(0, .282, .107, .02, .03, iron, 'alloy', undefined, 6);
      });
    }, rot);
  }
  for (let i = 0; i < 5; i++) wheel(-.84 + sin(2 * i) * .051, .3 + .599 * i, -.405, [0, i * .62], i);
  for (let i = 0; i < 3; i++) wheel(.872 - .042 * i, .3 + .599 * i, -.283, [0, i * 2.8], i + 5);
  wheel(.213, .807, .895, [H - .05, 0, -.19], 9);
}

function television({ piece, tile, box, face, cyl, ring, put, pipe, ball }) {
  tile('wood', .47, 0, wood);
  tile('grille', .63, .4, vents);
  tile('test', .2, .12, (c, r) => {
    rect(c, '#12212c');
    const bars = ['#e3e8dd','#ebcf58','#35cecc','#69bb73','#c6528a','#d14632','#3646b5'];
    bars.forEach((color, i) => {
      rect(c, color, i * 36.6, 0, 37, 176);
      rect(c, i % 2 ? '#1f1d27' : bars[6 - i], i * 36.6, 176, 37, 19);
    });
    rect(c, '#2b3661', 0, 195, 53, 63);
    rect(c, '#e5eedf', 53, 195, 58, 63);
    rect(c, '#65366d', 111, 195, 54, 63);
    for (let i = 0; i < 256; i += 3) rect(c, '#0c0e1d45', 0, i, 256, 1);
    for (let i = 0; i < 950; i++) rect(c, '#ffffff42', r() * 256, r() * 256, r() * 9, .8);
    const fade = c.createRadialGradient(128,128,50,128,128,166);
    fade.addColorStop(0, '#0f161f00');
    fade.addColorStop(1, '#090f1bed');
    rect(c, fade);
    line(c, '#fff4e120', 26, -8, 164, 97, -8);
  }, .68, 0);
  tile('dial', .45, .46, c => {
    rect(c, '#342c26');
    c.translate(128, 128);
    for (let i = 0; i < 24; i++) {
      rect(c, '#e7c690', -3, -106, 6, i % 2 ? 12 : 22);
      c.rotate(PI / 12);
    }
  });
  tile('brand', .6, .28, c => {
    rect(c, '#282723');
    label(c, 'Meridian', 14, 183, 227, 123, '#e7bd7f', 'italic 900 100px Georgia');
  });
  const walnut = 0x8b4929, teal = 0x48b9ac;
  for (const s of sides) for (const t of sides) piece('wood', s * 1.29, .24, t * .713, () => {
    cyl(0, 0, 0, .091, .415, walnut, 'wood', undefined, 12, .061);
    cyl(0, -.205, 0, .062, .052, brass, 'alloy');
  }, [-.103 * t, 0, .144 * s]);
  for (const y of [.465, 1.088]) piece('wood', 0, y, 0, () => {
    box(0, 0, 0, 3.45, .137, 1.911, walnut, .042, 'wood');
    box(0, .012, .956, 3.35, .025, .01, 0xe5a261, 0, 'wood');
  });
  for (const s of sides) {
    piece('wood', s * 1.591, .778, 0, () => box(0, 0, 0, .149, .49, 1.82, walnut, .032, 'wood'));
    piece('wood', s * .752, .774, .09, () => {
      box(0, 0, 0, 1.478, .453, 1.52, 0x562d1d, .018, 'wood');
      box(0, 0, .785, 1.467, .436, .122, 0xaf6737, .022, 'wood');
      for (const t of sides) cyl(t * .191, .032, .89, .038, .101, brass, 'alloy', [H]);
      box(0, .032, .954, .504, .052, .055, brass, .02, 'alloy');
    });
    piece('rubber', s * .879, 1.226, 0, () => box(0, 0, 0, .348, .149, 1.17, iron, .05, 'matte'));
  }
  piece('metal', 0, 2.022, -.267, () => {
    box(0, 0, -.608, 2.394, 1.435, .098, 0x24716e, .047, 'paint', undefined, 2);
    for (const s of sides) {
      box(1.197*s, 0, .013, .096, 1.44, 1.245, 0x24716e, .044);
      box(0, .706*s, .013, 2.425, .089, 1.245, 0x24716e, .041);
    }
    for (const s of sides) face(s * 1.248, 0, -.031, .697, .743, 'grille', [0, s * H], 0x497977);
  });
  piece('metal', 0, 2.022, .387, () => {
    // Leave a clear opening from the screen to the tension band and tube.
    for (const s of sides) {
      box(0, .747*s, 0, 2.565, .148, .733, teal, .072, 'paint', undefined, 3);
      box(1.255*s, 0, 0, .152, 1.495, .733, teal, .073, 'paint', undefined, 3);
      box(-.239, .664*s, .362, 1.95, .084, .155, 0xdcc89d, .039, 'alloy', undefined, 2);
      box(-.239+.939*s, 0, .362, .073, 1.328, .155, 0xdcc89d, .034, 'alloy', undefined, 2);
    }
    box(.969, 0, .294, .534, 1.423, .15, 0x194842, .032);
  });
  piece('glass', -.239, 2.022, .849, () => {
    box(0, 0, 0, 1.851, 1.302, .183, dark, .089, 'matte', undefined, 3);
    const glass = new THREE.PlaneGeometry(1.74, 1.194, 30, 22);
    const p = glass.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / .87, v = p.getY(i) / .597;
      p.setXYZ(i, u * .87 * (1 - .089 * v ** 6), v * .597 * (1 - .124 * u ** 6), .098 + .114 * (1 - u * u) * (1 - v * v));
    }
    glass.computeVertexNormals();
    put(glass, 0, 0, 0, white, 'test');
  });
  piece('metal', .969, 2.022, .82, () => {
    box(0, 0, 0, .438, 1.367, .144, 0xe1ca9a, .039, 'alloy');
    face(0, -.351, .075, .372, .492, 'grille', undefined, 0xdcc495);
    face(0, -.036, .076, .35, .096, 'brand');
  });
  for (const y of [2.202, 2.524]) piece('metal', .969, y, .916, () => {
    face(0, 0, -.021, .316, .316, 'dial');
    cyl(0, 0, .041, .099, .127, dark, 'matte', [H]);
    ring(0, 0, .095, .09, .011, brass, 'alloy');
    box(0, 0, .115, .029, .172, .044, brass, .01, 'alloy', [0, 0, y > 2.4 ? .7 : -.32]);
  });
  piece('metal', 0, 2.806, -.189, () => ball(0, 0, 0, .307, .136, .242, dark, 'matte'));
  for (const s of sides) piece('metal', .099 * s, 2.905, -.189, () => {
    pipe([[0, 0, 0], [s * .374, .267, -.051], [s * .842, .581, -.115]], .015, steel, 'alloy');
    ball(s * .842, .581, -.115, .036, .036, .036, iron);
  });
}

function vending({ piece, tile, box, face, cyl, ring }) {
  const red = 0xed2823, ox = 0x981b22;
  tile('vents', .6, .38, vents);
  tile('volt', .32, .1, c => {
    rect(c, '#d71918');
    for (let i = 0; i < 11; i++) line(c, '#ff5131', 6, i * 14, 263, i * 14 + 128, -7);
    label(c, 'VOLT', 23, 200, 217, 150, '#70161b', 'italic 900 100px Arial');
    label(c, 'VOLT', 20, 185, 217, 150, '#fff8cd', 'italic 900 100px Arial');
    rect(c, '#ffdd6c', 11, 213, 223, 7);
  }, .72, .24);
  tile('poster', .51, .16, (c, r) => {
    rect(c, '#eb251f');
    for (let i = 0; i < 145; i++) {
      c.beginPath();
      c.arc(r() * 256, r() * 256, r() * 5, 0, TAU);
      c.fillStyle = '#ff8f523f';
      c.fill();
    }
    line(c, '#ffae37', 20, -5, 228, 106, 145, 95, 182, 254, 47);
    line(c, '#ffeed3', 8, -5, 211, 99, 130, 91, 164, 267, 16);
    c.translate(128, 119);
    c.rotate(-.218);
    label(c, 'VOLT', -111, 33, 221, 63, '#92111a', 'italic 900 100px Arial');
    label(c, 'VOLT', -113, 29, 221, 63, '#fff6d1', 'italic 900 100px Arial');
    label(c, 'ICE COLD', -46, 51, 106, 13, '#fff6d1');
  }, null, .75);
  tile('can', .37, .21, c => {
    for (let i = 0; i < 3; i++) {
      line(c, '#aa9b85', 6, i * 86, 6, i * 86 + 36, 200, i * 86 + 86, 169);
      label(c, 'V', 13 + i * 85, 166, 56, 115, '#fff', 'italic 900 100px Arial');
    }
  });
  tile('ice', .19, .07, c => {
    rect(c, '#476571');
    line(c, '#deffff', 30, -12, 238, 107, -14);
    line(c, '#deffff', 8, 24, 238, 143, -14);
    line(c, '#a7e6ea', 17, 163, 267, 262, 12);
  }, null, 0);
  tile('price', .24, .01, c => {
    rect(c, '#06222b');
    label(c, '$1.50', 14, 199, 224, 143, '#79fff0', 'bold 100px monospace');
  }, .88, .04);
  tile('lamp', .28, .06, null, '#b5eaff', .03);
  for (const s of sides) piece('metal', s * .942, .098, 0, () =>
    box(0, 0, 0, .236, .196, 1.64, iron, .035, 'alloy'));
  piece('metal', 0, 1.779, -.37, () => {
    box(0, 0, -.552, 2.306, 3.289, .117, ox, .05, 'paint', undefined, 2);
    box(0, -1.592, .301, 2.183, .105, 1.75, dark, .036, 'matte');
  });
  for (const s of sides) piece('metal', s * 1.172, 1.793, -.041, () => {
    box(0, 0, 0, .168, 3.294, 1.907, red, .077, 'paint', undefined, 2);
    face(s * .086, .206, 0, 1.72, 2.635, 'poster', [0, s * H]);
    face(s * .086, -1.331, -.027, 1.528, .275, 'vents', [0, s * H], ox);
    box(0, -.012, .891, .131, 3.178, .085, red, .038);
  });
  piece('metal', 0, 3.374, -.019, () => box(0, 0, 0, 2.435, .189, 1.926, red, .084));
  piece('glass', 0, 3.061, .629, () => {
    box(0, 0, 0, 2.217, .466, .69, iron, .062, 'alloy');
    face(0, 0, .349, 2.111, .396, 'volt');
  });
  piece('metal', 0, .526, .604, () => {
    box(0, 0, 0, 2.23, .811, .747, red, .049);
    box(-.214, .043, .368, 1.514, .497, .087, dark, .04, 'matte');
    face(.86, .025, .378, .373, .572, 'vents', undefined, ox);
    box(0, -.322, .379, 2.189, .052, .025, steel, .012, 'alloy');
  });
  piece('metal', -.214, .578, 1.023, () => {
    box(0, 0, 0, 1.405, .31, .051, iron, .018, 'alloy');
    box(0, -.122, .032, 1.331, .035, .037, steel, .016, 'alloy');
  }, [-.184]);
  piece('metal', .858, 1.87, .61, () => {
    box(0, 0, 0, .503, 1.902, .725, red, .047);
    box(0, .039, .363, .409, 1.632, .073, dark, .028, 'matte');
    face(0, .661, .406, .333, .169, 'price');
    for (let i = 0; i < 12; i++)
      box((i % 3 - 1) * .105, .433 - Math.floor(i / 3) * .104, .404, .088, .078, .051, i === 11 ? red : cream, .012);
    box(0, -.115, .409, .279, .172, .058, steel, .02, 'alloy');
    box(0, -.115, .44, .183, .025, .015, dark);
    ring(0, -.423, .417, .089, .021, steel, 'alloy');
    box(0, -.659, .429, .241, .061, .061, red, .02);
  });
  const colors = [0xfb3433, 0x39bdca, 0xffb31b, 0x87c664, 0xee4631];
  for (let j = 0; j < 3; j++) {
    const y = 1.002 + j * .604;
    piece('metal', -.238, y, .614, () => {
      box(0, 0, 0, 1.674, .099, .682, steel, .012, 'alloy');
      box(0, 0, .343, 1.653, .069, .017, iron);
      box(0, .056, -.17, 1.592, .027, .044, white, 0, 'lamp');
      for (let i = -2; i <= 2; i++) box(.315 * i, 0, .356, .164, .041, .012, cream);
    });
    for (let i = -2; i <= 2; i++) piece('metal', -.238 + .315 * i, y + .285, .696, () => {
      const color = colors[(i + 2 + 3 * j) % 5];
      cyl(0, 0, 0, .132, .404, color, 'can', [0, -1.032], 16);
      for (const s of sides) {
        cyl(0, .205 * s, 0, .106, .049, color, 'alloy', [s < 0 ? PI : 0], 16, .13);
        cyl(0, .227 * s, 0, .113, .022, steel, 'alloy', undefined, 16);
      }
    });
  }
  for (const s of sides) piece('metal', -.238 + .835 * s, 1.867, .904, () => {
    box(0, 0, 0, .064, 1.887, .15, iron, .018);
    box(-s * .035, 0, -.031, .019, 1.828, .081, white, 0, 'lamp');
  });
  piece('glass', -.238, 1.871, .962, () =>
    box(0, 0, 0, 1.604, 1.851, .019, white, 0, 'ice'), undefined, .177);
}

// Extrude a side profile specified as [depth, height] pairs along local X.
function profile(points, thickness, bevelSize = .015) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(-z, y)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: thickness, bevelEnabled: !!bevelSize, bevelThickness: bevelSize,
    bevelSize, bevelSegments: 1, curveSegments: 1
  });
  g.translate(0, 0, -thickness / 2).rotateY(H);
  const { uv, position } = g.attributes;
  g.computeBoundingBox();
  const bounds = g.boundingBox, size = bounds.getSize(V());
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, (bounds.max.z - position.getZ(i)) / size.z, (position.getY(i) - bounds.min.y) / size.y);
  return g;
}

function arcade({ piece, tile, box, face, cyl, put, pipe, ball }) {
  const plum = 0x37234e, violet = 0x7433ab, pink = 0xff3479;
  function sunset(c, r) {
    const sky = c.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, '#170f33'); sky.addColorStop(.57, '#55278e'); sky.addColorStop(1, '#171536');
    rect(c, sky);
    for (let i = 0; i < 78; i++) rect(c, '#91dfea', r() * 256, r() * 172, r() * 3, 2);
    for (let i = -65; i < 66; i += 5) {
      const x = Math.sqrt(4356 - i * i);
      rect(c, `hsl(${30 - i * .66},100%,63%)`, 128 - x, 111 + i, x * 2, i < -13 ? 5 : 3.5);
    }
    for (let x = 0; x < 256; x += 8) rect(c, '#1b112c', x, 164 - 50 * r() * abs(x / 128 - 1), 8, 120);
    for (let i = -7; i <= 7; i++) line(c, '#ec4488', 1.7, 128 + 9 * i, 167, 128 + 55 * i, 256);
    for (let i = 0; i < 7; i++) rect(c, '#a44cd2', 0, 168 + i * i * 2.3, 256, 1.8);
  }
  function logo(c) {
    c.save();
    c.translate(0, 12);
    c.transform(1, -.092, 0, 1, 0, 0);
    for (let i = 0; i < 2; i++) {
      const text = i ? 'RUSH' : 'NOVA';
      label(c, text, 28, 135 + i * 91, 211, 93, '#1d072c', 'italic 900 100px Arial');
      label(c, text, 24, 125 + i * 91, 211, 93, i ? '#ff488c' : '#fff3ad', 'italic 900 100px Arial');
    }
    c.restore();
  }
  tile('sky', .58, .04, (c,r) => { sunset(c,r); logo(c); });
  tile('marquee', .28, .1, c => {
    rect(c, '#221340');
    for (let i = 0; i < 6; i++) line(c, '#b12e85', 8, 56 * i - 70, 256, 56 * i + 14, 0);
    label(c, 'NOVA', 10, 163, 119, 124, '#fff490', 'italic 900 100px Arial');
    label(c, 'RUSH', 131, 197, 114, 131, '#ff62b5', 'italic 900 100px Arial');
  }, .88, .14);
  tile('screen', .22, .01, (c,r) => {
    sunset(c, r);
    rect(c, '#18172d', 0, 0, 256, 27);
    label(c, '1UP   05290', 12, 20, 91, 10, '#8efaff', 'bold 100px monospace');
    label(c, 'HI   12300', 158, 20, 86, 10, '#ff73b7', 'bold 100px monospace');
    for (let i = 0; i < 6; i++) {
      const x = 35 + 36 * i, y = 49 + (i % 3) * 16;
      rect(c, '#ff7693', x - 8, y, 16, 7);
      rect(c, '#fff9bc', x - 3, y - 5, 6, 6);
      for (const s of sides) rect(c, '#ff469d', x + 8 * s - 2, y + 5, 4, 7);
    }
    for (let i = 0; i < 8; i++) rect(c, '#c6ffff', 124 - i * 3, 155 + 5 * i, 8 + i * 6, 5);
    rect(c, '#0acde5', 123, 167, 10, 19);
    rect(c, '#ffc332', 125, 195, 6, 19);
    for (let i = 0; i < 3; i++) rect(c, '#fff568', 126, 113 + i * 12, 4, 6);
    label(c, 'CREDIT  01', 75, 242, 106, 11, '#ffdf54', 'bold 100px monospace');
    for (let i = 0; i < 256; i += 3) rect(c, '#15142955', 0, i, 256, 1);
  }, .9, .06);
  tile('neon', .27, .21, null, '#2fdbe5', .07);
  tile('slot', .26, .2, null, '#fa3620', .07);
  tile('grille', .66, .44, vents);
  const outline = [[-.971,.064],[.707,.064],[.74,1.162],[1.109,1.465],[1.109,1.638],
    [.596,1.687],[.178,2.773],[.695,2.965],[.633,3.419],[-.911,3.419],[-.971,2.86]];
  piece('wood', 0, .092, -.117, () => box(0, 0, 0, 2.099, .184, 1.735, dark, .037, 'matte'));
  for (const s of sides) piece('wood', s * 1.023, 0, 0, () => {
    put(profile(outline, .09), 0, 0, 0, white, 'sky');
    for (let j = 0; j < outline.length; j++) {
      const [z,y] = outline[j], [z1,y1] = outline[(j + 1) % outline.length];
      pipe([[s * .037,y,z],[s * .037,y1,z1]], .028, pink);
    }
  });
  piece('wood', 0, 1.613, -.868, () => box(0, 0, 0, 1.986, 3.147, .156, plum, .028));
  piece('wood', 0, .684, .121, () => {
    box(0, 0, .54, 1.962, 1.217, .103, plum, .039);
    for (let i = 0; i < 3; i++) box(0, -.456 + .069 * i, .593, 1.932, .032, .015, i ? violet : pink);
    for (const s of sides) face(s * .688, .137, .595, .277, .362, 'grille', undefined, violet);
  });
  piece('metal', 0, .733, .741, () => {
    box(0, 0, 0, .819, .833, .105, dark, .041, 'matte');
    box(0, -.16, .059, .695, .341, .042, iron, .02, 'alloy');
    for (const s of sides) {
      box(.174 * s, .208, .078, .164, .246, .067, 0xe93724, .021, 'slot');
      box(.174 * s, .219, .114, .034, .152, .011, dark);
      box(.174 * s, -.147, .081, .157, .118, .022, dark);
    }
  });
  piece('wood', 0, 1.496, .484, () => {
    box(0, 0, 0, 1.981, .252, 1.25, violet, .044);
    box(0, .087, .621, 1.97, .044, .018, white, 0, 'neon');
    box(0, .134, 0, 1.95, .03, 1.229, dark, .012);
  });
  for (const s of sides) {
    piece('metal', .446 * s - .205, 1.66, .888, () => {
      cyl(0, 0, 0, .119, .053, iron, 'alloy');
      cyl(0, .109, 0, .025, .228, steel, 'alloy');
      ball(0, .228, 0, .089, .089, .089, s < 0 ? pink : 0x35dbe9);
    });
    for (let i = 0; i < 3; i++) piece('rubber', .446 * s + .01 + i * .143, 1.659, .911 - i * .037, () => {
      cyl(0, 0, 0, .069, .034, iron, 'matte', undefined, 12);
      cyl(0, .026, 0, .053, .041, [pink, 0xffcc42, 0x37dbef][i], 'paint', undefined, 12);
    });
  }
  piece('wood', 0, 2.235, .247, () => {
    for (const s of sides) {
      box(0, s*.616, -.125, 1.958, .124, .399, dark, .035, 'matte');
      box(s*.923, 0, -.125, .112, 1.183, .399, dark, .035, 'matte');
      box(0, s*.569, .057, 1.769, .042, .106, violet, .013);
      box(s*.862, 0, .057, .045, 1.157, .106, violet, .013);
    }
  }, [-.337]);
  piece('glass', 0, 2.282, .377, () => {
    box(0, 0, 0, 1.721, 1.127, .116, dark, .057);
    face(0, 0, .06, 1.608, 1.041, 'screen');
  }, [-.337]);
  piece('wood', 0, 3.156, -.168, () => {
    box(0, 0, 0, 1.974, .503, 1.559, plum, .038);
    box(0, -.242, .743, 1.933, .044, .083, white, .016, 'neon');
  });
  piece('glass', 0, 3.179, .629, () => {
    box(0, 0, 0, 1.961, .445, .106, dark, .036);
    face(0, 0, .056, 1.871, .383, 'marquee');
  }, [-.101]);
}

function taxi({ piece, tile, box, face, put, cyl, ring, pipe, at }) {
  const yellow = 0xffb712;
  tile('checker', .53, .1, c => {
    rect(c, '#ffe7a1');
    for (let i = 0; i < 12; i++) rect(c, '#1b1916', i * 256 / 12, i % 2 * 128, 22, 128);
  });
  tile('cab', .48, .09, c => {
    rect(c, '#ffc12a');
    label(c, 'TAXI', 19, 205, 218, 157, '#17171b');
  }, .46);
  tile('plate', .4, .23, c => {
    rect(c, '#252534');
    label(c, '8R-421', 14, 194, 228, 129, '#ffca68');
  });
  function glass(c) {
    const gradient = c.createLinearGradient(0, 0, 23, 256);
    gradient.addColorStop(0, '#6593a2');
    gradient.addColorStop(.44, '#314955');
    gradient.addColorStop(1, '#14212e');
    rect(c, gradient);
    for (let i = 0; i < 2; i++) line(c, '#9fbfc82c', i ? 38 : 10, 100 + 40 * i, 0, -15 + 40 * i, 256);
  }
  tile('window', .19, .23, glass, null, .25);
  tile('broken', .26, .26, (c, r) => {
    glass(c);
    for (let i = 0; i < 14; i++) {
      const a = i * TAU / 14;
      let x = 83, y = 148;
      for (let j = 0; j < 7; j++) {
        const u = x + 21 * cos(a) + 13 * (r() - .5), v = y + 26 * sin(a) + 15 * (r() - .5);
        line(c, '#d3f5ffba', 2 - j * .23, x, y, u, v);
        if (j < 3) line(c, '#d8faff83', 1, u, v, 83 + (j + 1) * 22 * cos(a + .47), 148 + (j + 1) * 25 * sin(a + .47));
        x = u; y = v;
      }
    }
  });
  tile('rust', .7, .28, (c, r) => {
    rect(c, '#ffb209');
    for (let i = 0; i < 360; i++) {
      const x = 250 - r() ** 2 * 106, y = r() * 256;
      line(c, i % 2 ? '#58220fa8' : '#ffd99077', r() * 4, x, y, x - r() * 43, y + r() * 7);
    }
  }, null, 1.6);
  tile('headlight', .2, .24, null, '#fff2bc', .15);
  piece('metal', -.024, .546, 0, () => {
    box(0, .068, 0, 3.757, .136, 1.594, iron, .058, 'matte');
    for (const s of sides) {
      for (const t of sides) {
        box(1.337*t, .432, .928*s, 1.073, .234, .124, yellow, .059);
        box(1.776*t, .225, .884*s, .169, .449, .167, yellow, .051);
        box(1.195*t, .603, .9*s, .791, .155, .133, yellow, .053);
      }
      box(.026, .681, .911*s, 2.37, .118, .083, yellow, .031);
    }
    box(-1.81, .328, 0, .091, .494, 1.84, yellow, .035);
  });
  piece('fabric', -.17, .717, 0, () => box(0, 0, 0, 1.553, .05, 1.446, 0x35333b, .023, 'matte'));
  for (const s of sides) {
    for (const t of sides) {
      const x = t * 1.255, z = s * .93;
      piece('rubber', x, .423, z, () => {
        cyl(0, 0, 0, .427, .362, 0x242328, 'matte', [H], 28);
        for (const a of sides) ring(0, 0, .16 * a, .354, .061, 0x29282c, 'matte');
        for (let i = 0; i < 24; i++) at(0, 0, 0, [0, 0, i * PI / 12], () =>
          box(0, .426, 0, .069, .019, .272, 0x323036, 0, 'matte', [0, .114]));
      }, [0, t + s === 2 ? -.24 : 0]);
      piece('metal', x, .423, z, () => {
        cyl(0, 0, .198 * s, .272, .081, steel, 'alloy', [H]);
        ring(0, 0, .242 * s, .244, .025, steel, 'alloy');
        cyl(0, 0, .252 * s, .103, .052, iron, 'alloy', [H], 8);
        for (let i = 0; i < 8; i++)
          cyl(.176 * cos(i * PI / 4), .176 * sin(i * PI / 4), s * .24, .042, .015, dark, 'matte', [H], 8);
      }, [0, t + s === 2 ? -.24 : 0]);
      piece('metal', .411 * t - .051, .862, s * .985, () => {
        box(0, 0, 0, .792, .847, .098, yellow, .032);
        face(0, .21, s * .051, .785, .119, 'checker', [0, s < 0 ? PI : 0]);
        box(-.222, .099, s * .063, .159, .043, .048, iron, .017, 'alloy');
        box(0, -.334, s * .047, .79, .049, .027, dark, .012);
        if (t > 0) face(.018, -.104, s * .055, .519, .195, 'cab', [0, s < 0 ? PI : 0]);
      }, [0, s + t === 2 ? -.092 : 0]);
    }
    piece('metal', -.058, .398, .971 * s, () => box(0, 0, 0, 1.61, .113, .132, iron, .037, 'alloy'));
    piece('glass', 0, 0, .885 * s, () => {
      put(profile([[-1.183,1.303],[-.86,1.842],[-.192,1.842],[-.192,1.303]], .052), 0, 0, 0, white, 'window', [0,H]);
      put(profile([[-.123,1.303],[-.123,1.842],[.415,1.842],[.947,1.303]], .052), 0, 0, 0, white, s > 0 ? 'broken' : 'window', [0,H]);
    }, undefined, .46);
    piece('metal', 0, 0, .885 * s, () => {
      box(-.158, 1.583, 0, .077, .614, .097, iron, .012);
      box(-.098, 1.299, 0, 2.293, .055, .086, iron, .013);
    });
    piece('metal', 0, 0, .909 * s, () => {
      box(.711, 1.574, 0, .09, .908, .104, yellow, .024, 'paint', [0, 0, .785]);
      box(-1.064, 1.568, 0, .18, .815, .104, yellow, .022, 'paint', [0, 0, -.564]);
      box(.743, 1.348, .127 * s, .163, .142, .279, iron, .051);
    });
  }
  piece('glass', .706, 1.582, 0, () =>
    box(0, 0, 0, .072, .781, 1.798, white, .022, 'broken'), [0, 0, .785], .57);
  piece('glass', -1.056, 1.582, 0, () =>
    box(0, 0, 0, .075, .725, 1.739, white, .023, 'window'), [0, 0, -.564], .48);
  piece('metal', -.201, 1.896, 0, () => box(0, 0, 0, 1.527, .155, 1.891, yellow, .07, 'paint', undefined, 2));
  piece('glass', -.088, 2.119, 0, () => {
    box(0, -.119, 0, .872, .082, .589, dark, .03);
    box(0, .035, 0, .78, .26, .511, 0xffc130, .054);
    face(0, .039, .258, .65, .176, 'cab');
    face(.392, .039, 0, .432, .155, 'cab', [0,H]);
  }, [0, .07, -.048]);
  piece('metal', -1.51, 1.167, 0, () => {
    box(0, 0, 0, .694, .194, 1.955, yellow, .067);
    for (const s of sides) box(-.36, -.207, s * .71, .069, .201, .429, 0xb22119, .028);
    box(-.381, -.524, 0, .182, .199, 2.018, steel, .041, 'alloy');
  });
  // A folded bonnet leaves the radiator, hoses and broken lamp socket visible.
  piece('metal', 1.221, 1.27, 0, () => box(0, 0, 0, .508, .114, 1.935, yellow, .035), [.034, 0, .21]);
  piece('metal', 1.636, 1.27, -.06, () => box(0, 0, 0, .448, .124, 1.852, white, .04, 'rust'), [.164, -.029, -.293]);
  piece('metal', 1.843, .895, -.02, () => {
    box(0, 0, 0, .118, .421, 1.914, iron, .044);
    for (let i = -2; i < 3; i++) box(.066, i * .063, 0, .031, .029, .89, steel, .009, 'alloy');
    for (const s of sides) {
      cyl(.079, .019, .695 * s, .176, .088, dark, 'matte', [0, 0, H]);
      ring(.121, .019, .695 * s, .168, .018, steel, 'alloy', [0, H]);
    }
    pipe([[.082, .026, .682], [.134, -.083, .668], [.11, -.252, .814], [.095, -.318, .807]], .014, 0xae3920);
  });
  piece('glass', 1.975, .916, -.715, () => cyl(0, 0, 0, .143, .041, cream, 'headlight', [0, 0, H]));
  piece('metal', 1.871, .544, 0, () => {
    box(0, 0, 0, .167, .183, 2.009, steel, .057, 'alloy');
    box(.081, .011, 0, .019, .07, 1.961, dark);
    face(.094, 0, -.062, .535, .159, 'plate', [0, H]);
  }, [.137, -.031]);
}

function golem({ piece, tile, box, put, ring, cyl, pipe }) {
  const basalt = 0x65616a, granite = 0xa19891, shale = 0x837980;
  tile('stone', .96, 0, (c, r) => {
    rect(c, '#e3ded8');
    for (let i = 0; i < 650; i++) {
      const x = r() * 256, y = r() * 256, size = r() ** 5 * 42 + 1;
      c.beginPath();
      c.moveTo(x, y);
      for (let j = 0; j < 6; j++) c.lineTo(x + cos(j) * r() * size, y + sin(j) * r() * size);
      c.fillStyle = i % 2 ? '#3127381f' : '#ffffe82d';
      c.fill();
    }
    for (let i = 0; i < 7; i++) {
      let x = r() * 256, y = 0;
      for (let j = 0; j < 6; j++) {
        const u = x + 36 * (r() - .5), v = y + r() * 24;
        line(c, '#3a2e3c88', 2 - j * .3, x, y, u, v);
        line(c, '#fffad865', 1, x - 2, y, u - 2, v);
        x = u; y = v;
      }
    }
  }, null, 1.45);
  tile('amethyst', .27, .17, c => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#f5caff'); g.addColorStop(.36, '#ba54ff'); g.addColorStop(1, '#381284');
    rect(c, g);
    for (let i = 0; i < 6; i++) rect(c, i % 2 ? '#320b6535' : '#e1f0ff30', i * 42.66, 0, 43, 256);
  }, .77, .2);
  tile('rune', .33, .18, null, '#c080ff', .12);
  const random = randomSource(131);
  function stone(x,y,z,w,h,d,color,rot) {
    const g = bevel(w,h,d,min(w,h,d) * .232);
    const p = g.attributes.position;
    const skew = (random() - .5) * .159, taper = (random() - .5) * .2;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i), b = p.getY(i), c = p.getZ(i);
      p.setXYZ(i, a * (1 + taper * b / h) + skew * b, b, c + .032 * sin(a * 7 + b * 5));
    }
    const rock = g.toNonIndexed();
    rock.computeVertexNormals();
    put(rock, x, y, z, color, 'stone', rot);
  }
  function shard(x, y, z, r, h, rot) {
    piece('crystal', x, y, z, () => {
      const points = [[r * .61,0],[r,h * .38],[r * .8,h * .73],[.003,h]];
      const g = new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), 6).toNonIndexed();
      g.computeVertexNormals();
      put(g, 0, 0, 0, white, 'amethyst');
      cyl(0, 0, 0, r * .61, .018, 0x7b3aa2, 'amethyst', undefined, 6);
    }, rot);
  }
  piece('stone', 0, .129, 0, () => {
    cyl(0, 0, 0, 1.434, .258, basalt, 'stone', undefined, 10, 1.493);
    cyl(0, .095, 0, 1.479, .083, granite, 'stone', undefined, 10);
  });
  for (const s of sides) {
    piece('stone', s * .54, .457, .136, () => {
      stone(0, 0, 0, .869, .423, 1.099, shale);
      for (let i = -1; i <= 1; i++) stone(i * .237, -.025, .496, .224, .306, .291, granite);
    }, [0, s * .14]);
    piece('stone', s * .496, .85, -.073, () => {
      stone(0, 0, 0, .649, .712, .76, basalt);
      stone(0, .057, .357, .563, .465, .244, granite);
    }, [0, s * .11, s * .079]);
    piece('stone', s * .37, 1.245, -.137, () => stone(0, 0, 0, .678, .658, .734, shale), [0, 0, s * .198]);
    piece('stone', s * 1.14, 2.289, -.031, () => {
      stone(0, 0, 0, .947, .748, 1.088, granite);
      stone(s * .033, -.213, .008, 1.037, .307, 1.122, basalt);
      pipe([[-.27,.124,.554],[0,-.013,.582],[.27,.124,.554]], .026, 0xb656ff, 'rune');
    }, [.073, s * .122, -s * .199]);
    piece('stone', s * 1.342, 1.863, .129, () => stone(0, 0, 0, .606, .803, .719, basalt), [-.33,0,s * .14]);
    piece('stone', s * 1.412, 1.519, .375, () => {
      stone(0, 0, 0, .79, .723, .819, shale);
      stone(0, .227, 0, .853, .183, .85, granite);
    }, [-.38,0,-s * .158]);
    piece('stone', s * 1.35, 1.078, .648, () => {
      stone(0, .018, 0, .762, .601, .703, basalt);
      for (let i = -1; i <= 1; i++) stone(.233 * i, -.045, .274, .211, .466, .313, granite);
      stone(-s * .343, .081, .113, .258, .277, .368, shale);
    }, [-.167,s * .169]);
    shard(s * 1.056, 2.487, -.165, .228, .889, [-.325, .28, -s * .396]);
    shard(s * 1.27, 2.391, .035, .174, .728, [.021, .25, -s * .872]);
    shard(s * .946, 2.446, .044, .142, .563, [.28, .057, -s * .148]);
    shard(s * 1.61, 1.534, .367, .114, .47, [.189, .03, -s * .705]);
  }
  piece('stone', 0, 1.611, -.048, () => {
    stone(0, 0, 0, 1.361, .673, .988, basalt);
    stone(0, -.093, .415, 1.17, .217, .302, granite);
  });
  piece('stone', 0, 2.156, -.079, () => {
    stone(0, 0, 0, 1.769, .983, 1.177, shale);
    for (const s of sides) stone(s * .455, .083, .512, .866, .538, .344, granite, [0, s * .169, s * .303]);
    cyl(0, -.069, .729, .431, .18, basalt, 'stone', [H], 8);
    ring(0, -.069, .82, .343, .039, brass, 'alloy', undefined, 8);
  });
  shard(0, 2.087, .774, .308, .498, [H, .139]);
  piece('stone', 0, 2.856, .179, () => {
    stone(0, 0, 0, 1.008, .86, .897, shale);
    stone(0, .287, .037, 1.088, .331, .941, granite);
    stone(0, .011, .443, .889, .252, .134, 0x322d3c);
    stone(0, -.253, .361, .681, .289, .398, basalt);
    for (const s of sides) stone(s * .269, .157, .466, .523, .185, .246, granite, [0, 0, s * .216]);
  }, [.066]);
  for (const s of sides) piece('crystal', s * .212, 2.818, .706, () =>
    box(0, 0, 0, .266, .069, .051, white, .022, 'rune'), [0,0,s * .225]);
  shard(0, 3.165, .124, .147, .414, [-.263]);
}

function reactor({ piece, tile, box, face, cyl, ring, pipe, put, at }) {
  const amber = 0xff9521, shell = 0xbec9c6, gun = 0x465366;
  tile('caution', .51, .31, stripes);
  tile('coil', .26, .31, null, '#25eaff', .09);
  tile('alarm', .36, .11, null, '#ff4417', .08);
  tile('vents', .53, .59, vents);
  tile('plasma', .17, .12, (c,r) => {
    const g = c.createLinearGradient(0, 0, 256, 0);
    for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, i % 2 ? '#e1ffff' : '#1f9fe5');
    rect(c, g);
    for (let i = 0; i < 320; i++) rect(c, '#fffbee8c', r() * 256, r() * 256, r() * 2, r() * 81);
  }, 1, 0);
  tile('serial', .64, .24, c => {
    rect(c, '#20232b');
    label(c, 'RX  09', 21, 174, 214, 127, '#eff3e1', '900 100px monospace');
    rect(c, '#ffa11f', 21, 202, 214, 13);
  });
  // Segmented containment drums leave the luminous column visible between struts.
  for (const s of sides) {
    const y = 1.75 + s * 1.324;
    piece('metal', 0, y, 0, () => {
      cyl(0, 0, 0, 1.346, .486, gun, 'alloy', undefined, 24);
      cyl(0, .258 * s, 0, 1.393, .146, iron, 'alloy', undefined, 32);
      cyl(0, .375 * s, 0, 1.181, .102, gun, 'alloy', undefined, 24);
      ring(0, .331 * s, 0, 1.224, .034, white, 'coil', [H], 40);
      cyl(0, -.306 * s, 0, 1.148, .189, iron, 'alloy', undefined, 24);
      cyl(0, -.424 * s, 0, .942, .117, shell, 'alloy', undefined, 24);
      ring(0, -.488 * s, 0, .769, .048, white, 'coil', [H], 36);
    });
    for (let j = 0; j < 8; j++) piece('metal', 0, y, 0, () => {
      box(0, 0, 1.32, .93, .481, .301, j % 2 ? amber : shell, .068);
      box(0, -.182 * s, 1.455, .788, .075, .056, iron, .013, 'alloy');
      face(0, .028 * s, 1.476, .615, .201, j % 2 ? 'vents' : s > 0 ? 'serial' : 'caution', undefined, j % 2 ? gun : white);
      for (const t of sides) cyl(t * .382, .052 * s, 1.476, .045, .028, iron, 'alloy', [H], 6);
      box(0, -.184 * s, 1.489, .436, .033, .012, white, 0, 'coil');
    }, [0, PI * j / 4]);
  }
  for (let j = 0; j < 4; j++) {
    const angle = (j - .5) * H;
    piece('metal', 0, 1.75, 0, () => {
      box(0, 0, 1.277, .376, 2.273, .327, iron, .043, 'alloy');
      box(0, 0, 1.456, .341, 1.356, .154, amber, .042);
      box(0, 0, 1.532, .176, 1.162, .058, dark, .018);
      for (let i = -3; i <= 3; i++)
        box(0, i * .143, 1.567, .105, .071, .021, white, .006, i > 1 ? 'alarm' : 'coil');
      for (const s of sides) {
        box(0, .888 * s, 1.363, .463, .436, .401, shell, .045);
        face(0, .888 * s, 1.566, .362, .144, 'caution');
        cyl(s * .235, 0, 1.296, .052, 1.498, steel, 'alloy', undefined, 10);
      }
    }, [0, angle]);
    for (const t of sides) piece('metal', 0, 1.75, 0, () => {
      const points = [[.091,1.319,1.408],[.242,1.108,1.576],[.348,.76,1.591],
        [.374,.091,1.49],[.382,-.72,1.547],[.273,-1.117,1.571],[.099,-1.307,1.382]];
      pipe(points.map(([x,y,z]) => [t * x,y,z]), .066, t < 0 ? gun : 0xb76432, 'alloy');
      for (const s of sides) cyl(.363 * t, .431 * s, 1.519, .093, .127, steel, 'alloy', undefined, 10);
    }, [0, angle]);
  }
  piece('crystal', 0, 1.75, 0, () => {
    cyl(0, 0, 0, .492, 1.91, white, 'plasma', undefined, 32);
    put(new THREE.IcosahedronGeometry(.642, 1), 0, 0, 0, white, 'plasma');
  });
  for (const s of sides) piece('crystal', 0, 1.75 + s * .539, 0, () => {
    ring(0, 0, 0, .718, .063, white, 'coil', [H], 40);
    ring(0, s * .154, 0, .689, .084, steel, 'alloy', [H], 40);
    for (let j = 0; j < 8; j++) at(0,0,0,[0,PI * j / 4], () => {
      box(0, s * .146, .715, .147, .433, .157, gun, .025, 'alloy');
      box(0, s * .043, .799, .068, .159, .023, white, .006, 'coil');
    });
  });
  for (let j = 0; j < 4; j++) piece('crystal', 0, 1.75, 0, () => {
    for (const s of sides) {
      cyl(.596 * s, 0, .666, .045, 1.739, white, 'coil', undefined, 10);
      for (const t of sides) cyl(.596 * s, .674 * t, .666, .091, .378, brass, 'alloy', undefined, 10);
    }
  }, [0, j * H]);
  piece('metal', 0, 3.485, 0, () => {
    cyl(0, 0, 0, .96, .12, iron, 'alloy', undefined, 32);
    ring(0, .043, 0, .788, .048, white, 'coil', [H], 36);
    cyl(0, .061, 0, .637, .071, amber, 'paint', undefined, 12);
    for (let j = 0; j < 12; j++) cyl(.536 * sin(j * PI / 6), .097, .536 * cos(j * PI / 6), .046, .033, gun, 'alloy', undefined, 6);
  });
}

const targets = [null, archives, armchair, raceShop, television, vending, arcade, taxi, golem, reactor];

export function buildTarget(index, add) {
  const build = targets[index];
  if (!build) throw new RangeError(`Unknown target index: ${index}`);
  const kit = workshop(index, add);
  build(kit);
  return kit.finish();
}
