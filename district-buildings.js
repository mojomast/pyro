// Metres, Y up. Each quadrant owns its corner, door post, two elevations
// and two half-span roof bays. Nothing below a lintel spans the entry.
const shells = {
  warehouse: {
    eave: 5.65, pitch: 0.17, opening: 2.22, lintel: 4.05, sill: 2.25, head: 4.05,
    frame: 0x39474b, cladding: 0x728582, trim: 0xe6ae45, base: 0xa4583e,
    roof: 0x57686b, glass: 0x99bec1, title: 'FREIGHT DEPOT', rear: 'DISPATCH',
  },
  office: {
    eave: 4.85, pitch: 0, opening: 1.82, lintel: 3.16, sill: 0.48, head: 3.84,
    frame: 0x273944, cladding: 0xd2cfc0, trim: 0x24848b, base: 0x8c928f,
    roof: 0x848d90, glass: 0x76b3c9, title: 'ADMINISTRATION', rear: 'STAFF ENTRY',
  },
  garage: {
    eave: 4.58, pitch: 0, opening: 2.46, lintel: 3.65, sill: 1.64, head: 2.62,
    frame: 0x333b40, cladding: 0xe2d9bc, trim: 0xc13c2c, base: 0x595e5e,
    roof: 0x555a60, glass: 0xa3c3bf, title: 'MOTOR WORKS', rear: 'SERVICE',
  },
  market: {
    eave: 4.38, pitch: 0.255, opening: 1.88, lintel: 3.26, sill: 0.68, head: 3.04,
    frame: 0x75452b, cladding: 0xb8804b, trim: 0x216252, base: 0x3d7260,
    roof: 0x9d4932, glass: 0xb4d6c5, title: 'CENTRAL MARKET', rear: 'DELIVERIES',
  },
};

const dark = 0x242e32, zinc = 0x959e9b, cream = 0xffedc6, light = 0xfff2d6;
const directions = [-1, 1];

export function buildShell(api, style) {
  const p = style === 'storage' ? {...shells.warehouse, title:'SOUTH STORAGE',
    trim:0xa7dfdb, frame:0x163d50, cladding:0x427ba0, base:0x896358, pitch:.08}
    : style === 'service' ? {...shells.garage, title:'SERVICE BAY',
      trim:0x21715b, cladding:0xe0bd6b, base:0x305053, frame:0x21403b} : shells[style];
  if(style==='storage')style='warehouse';
  if(style==='service')style='garage';
  const { eave, pitch, opening, lintel, sill, head, frame, cladding, trim, base } = p;
  const market = style === 'market', office = style === 'office';
  const garage = style === 'garage', warehouse = style === 'warehouse';
  const structure = market ? 'wood' : 'metal';
  const face = market ? 5.54 : 5.65;
  const roofY = x => eave + (7 - Math.abs(x)) * pitch;
  const box = (x, y, z, w, h, d, color, texture = 'metal', roll = 0) =>
    api.box([x, y, z], [w, h, d], color, [0, 0, roll], texture);
  const pipe = (x, y, z, radius, height, color, axis = 'y') =>
    api.cyl([x, y, z], radius, height, color, axis, 'metal');

  for (const sz of [1, -1]) {
    for (const sx of directions) {
      const zone = (sz < 0 ? 2 : 0) + (sx > 0 ? 1 : 0);
      const part = (name, kind, role, draw) =>
        api.part({ name: `${name} ${zone + 1}`, kind, role, zone }, draw);

      function column(jamb) {
        const x = sx * (jamb ? opening + 0.18 : 6.67);
        const z = sz * (jamb ? face + 0.04 : 5.67);
        const concrete = office || garage;
        part(jamb ? 'Portal post' : 'Corner pier', concrete ? 'stone' : structure, 'support', () => {
          box(x, eave / 2, z, 0.36, eave, 0.36, concrete ? cladding : frame,
            concrete ? 'concrete' : structure);
          box(x, 0.16, z, 0.45, 0.32, 0.45, base, 'concrete');
          box(x, eave - 0.16, z, 0.44, 0.32, 0.44, frame, structure);
          if (warehouse || garage) {
            // Replaceable impact guards with two reflective bands.
            box(x, 0.81, z, 0.395, 1.08, 0.395, garage ? trim : frame);
            for (const y of [1.03, 1.24])
              box(x, y, z, 0.41, 0.095, 0.41, garage ? cream : trim);
            if (jamb) box(x - sx * 0.19, lintel / 2, z, 0.055, lintel, 0.16, dark);
          } else if (market) {
            for (const y of [0.44, 3.05, 3.29]) box(x, y, z, 0.39, 0.09, 0.39, dark);
          } else {
            box(x, 2.37, z + sz * 0.19, 0.12, 4.1, 0.035, trim);
          }
        });
      }

      // A bay is drawn in elevation coordinates: u runs away from the
      // centreline, v is the offset towards the street. Break at each
      // change in material to keep the window's collider independent.
      function elevation(side) {
        const start = side ? 0 : opening + 0.36;
        const span = (side ? 5.49 : 6.49) - start;
        const mid = span / 2, plane = side ? face + 1 : face;
        const name = side ? 'Side' : 'End';
        function panel(u, y, v, w, h, d, color, texture = 'metal') {
          const a = start + u, b = plane + v;
          if (side) box(sx * b, y, sz * a, d, h, w, color, texture);
          else box(sx * a, y, sz * b, w, h, d, color, texture);
        }
        const band = (y, v, h, d, color, texture) =>
          panel(mid, y, v, span, h, d, color, texture);
        const shutter = garage && !side;
        part(`${name} ${shutter ? 'shutter' : 'dado'}`, shutter ? 'metal' : market ? 'wood' : 'stone', 'wall', () => {
          const surface = shutter ? 'metal' : market ? 'wood' : warehouse ? 'brick' : 'concrete';
          band(sill / 2, 0, sill, 0.22, base, surface);
          band(0.11, 0, 0.22, 0.28, dark, 'concrete');
          band(sill - 0.055, 0.02, 0.11, 0.32, market ? cladding : zinc, structure);
          if (shutter) {
            for (let i = 1; i < 8; i++) band(0.2 + i * 0.17, 0.12, 0.044, 0.04, zinc);
            panel(mid, 0.42, 0.15, 0.44, 0.085, 0.07, dark);
          } else if (market) {
            for (let i = 0; i < 5; i++)
              panel((i + 0.5) * span / 5, 0.39, 0.13, span / 5 - 0.085, 0.28, 0.05, trim, 'wood');
          } else if (!office) {
            band(0.85, -0.115, 0.16, 0.04, frame);
            band(sill - 0.29, 0.115, 0.13, 0.035, trim);
          }
        });

        part(`${name} glazing`, 'glass', 'window', () => {
          const height = head - sill, y = sill + height / 2;
          const count = side ? (office ? 4 : 6) : (office ? 3 : 4);
          band(y, -0.03, height, 0.037, p.glass, 'glass');
          for (let i = 0; i <= count; i++) {
            const edge = i === 0 || i === count;
            const u = edge ? (i ? span - 0.055 : 0.055) : span * i / count;
            panel(u, y, 0, edge ? 0.11 : office ? 0.085 : 0.052, height, edge ? 0.19 : 0.14, frame, structure);
            if (office && !edge) {
              panel(u, y, 0.16, 0.085, height, 0.27, cladding, 'concrete');
              panel(u, y, 0.29, 0.091, height, 0.035, zinc);
            }
          }
          for (const t of [sill + 0.04, head - 0.04]) band(t, 0, 0.08, 0.16, frame, structure);
          if (!garage) band(head - (warehouse ? height / 2 : 0.58), 0, 0.065, 0.13, frame, structure);
          if (warehouse) band(head - 0.44, 0, 0.038, 0.11, frame);
        });

        const high = eave - head + pitch * 0.49;
        part(`${name} spandrel`, garage || office ? 'stone' : structure, 'wall', () => {
          band(head + high / 2, 0, high, 0.22, cladding, garage || office ? 'concrete' : structure);
          band(head + 0.075, 0, 0.15, 0.31, frame, structure);
          if (warehouse || market) {
            const n = market ? 6 : side ? 12 : 9;
            for (let i = 0; i < n; i++)
              panel((i + 0.5) * span / n, head + high / 2, 0.125, 0.052, high, 0.055, frame, structure);
            band(eave - 0.19, -0.12, 0.17, 0.12, frame, structure);
          } else if (office) {
            band(head + 0.22, 0.12, 0.095, 0.065, trim);
            band(head + 0.34, 0.14, 0.12, 0.29, cladding, 'concrete');
            band(head + 0.41, 0.14, 0.035, 0.3, frame);
            for (let i = 1; i < (side ? 4 : 3); i++)
              panel(span * i / (side ? 4 : 3), head + high / 2, 0.12, 0.025, high, 0.03, base);
          } else {
            band(3.92, 0.12, 0.38, 0.095, trim);
            band(4.25, 0.12, 0.075, 0.095, trim);
            if (shutter) {
              band(3.17, 0.12, 0.8, 0.055, base);
              for (let i = 0; i < 4; i++) band(2.89 + i * 0.17, 0.15, 0.045, 0.04, zinc);
              for (const u of [0.07, span - 0.07]) panel(u, 3.17, 0.18, 0.14, 0.85, 0.15, frame);
              panel(mid, 3.17, 0.22, 1.29, 0.56, 0.12, cladding);
              api.sign([sx * (start + mid), 3.17, sz * 5.94], [1.2, 0.47],
                sx * sz < 0 ? 'BAY 01' : 'BAY 03', frame, cream, sz > 0 ? 0 : Math.PI);
            }
          }
        });

        if (market && (side || sz > 0)) {
          part(`${name} striped awning`, 'fabric', 'detail', () => {
            const n = side ? 9 : 7, w = span / n;
            for (let i = 0; i < n; i++) {
              const a = start + (i + 0.5) * w, color = i % 2 ? cream : trim;
              const pos = side ? [sx * 6.8, 3.17, sz * a] : [sx * a, 3.17, 5.8];
              const rot = side ? [0, 0, -sx * 0.88] : [0.88, 0, 0];
              api.box(pos, side ? [0.51, 0.045, w] : [w, 0.045, 0.51], color, rot, 'plain');
              panel(a - start, 2.87, 0.415, w, 0.22, 0.045, color, 'plain');
            }
            band(2.98, 0.37, 0.055, 0.055, dark);
          });
        }
      }

      function portal() {
        const x = sx * opening / 2, z = sz * face, h = eave - lintel;
        part(office ? 'Entry transom' : 'Door head', office ? 'glass' : structure, office ? 'window' : 'wall', () => {
          box(x, lintel + h / 2, z, opening, h, office ? 0.06 : 0.24,
            office ? p.glass : cladding, office ? 'glass' : structure);
          box(x, lintel + 0.095, z, opening, 0.19, 0.32, frame, structure);
          if (office) {
            for (const k of [0.04, opening / 2])
              box(sx * k, lintel + h / 2, z, 0.08, h, 0.17, frame);
            box(x, 4.35, z, opening, 1, 0.28, frame);
          } else if (!market) {
            pipe(x, lintel + 0.25, z - sz * 0.25, 0.2, opening, zinc, 'x');
            box(x, lintel + 0.19, z + sz * 0.13, opening, 0.3, 0.19, trim);
          }
          box(x, lintel + 0.03, z - sz * 0.2, 0.93, 0.08, 0.13, light, 'glow');
        });
        if (pitch) {
          // The stepped tops of the individual sheets tuck into the rake trim.
          part('Gable sheets', structure, 'wall', () => {
            const w = 6.82 / 12, alternate = warehouse ? 0x657977 : 0xab7446;
            for (let i = 0; i < 12; i++) {
              const u = (i + 0.5) * w, height = roofY(u) - eave + 0.045;
              box(sx * u, eave + height / 2 - 0.025, z, w, height, 0.18,
                i % 2 ? cladding : alternate, structure);
            }
            if (warehouse) {
              box(sx * 0.71, eave + 0.49, sz * 5.77, 1.42, 0.66, 0.09, dark);
              for (let i = 0; i < 4; i++)
                box(sx * 0.71, eave + 0.27 + i * 0.14, sz * 5.83, 1.38, 0.065, 0.12, zinc);
            } else {
              // King post and diagonal timber braces on the end truss.
              box(sx * 0.075, eave + 0.85, sz * 5.71, 0.15, 1.7, 0.15, frame, 'wood');
              box(sx * 1.47, eave + 0.53, sz * 5.71, 3.1, 0.14, 0.15, frame, 'wood', sx * 0.33);
            }
            box(sx * 3.41, eave, z, 6.82, 0.18, 0.31, frame, structure);
            box(sx * 3.41, roofY(3.41) - 0.05, z, 6.82 * Math.hypot(1, pitch), 0.22, 0.29,
              frame, structure, -sx * Math.atan(pitch));
          });
        }
      }

      function drainage() {
        part('Rain leader', 'metal', 'detail', () => {
          const z = sz * (market ? 5.69 : 5.28);
          pipe(sx * 6.88, eave / 2, z, 0.068, eave, zinc);
          for (const y of [0.4, 2.36, eave - 0.4])
            box(sx * 6.8, y, z, 0.32, 0.065, 0.17, frame);
          pipe(sx * 6.88, 0.35, z, 0.088, 0.7, dark);
        });
      }

      function roofBay(outer) {
        const z = sz * (outer ? 4.5 : 1.5);
        const run = market ? 0.86 : 0, end = 6.93;
        const centre = (run + end) / 2, angle = -sx * Math.atan(pitch);
        const length = (end - run) * Math.hypot(1, pitch);
        const y = roofY(centre);
        part(outer ? 'Eaves bay' : 'Inner roof bay', office ? 'stone' : structure, 'roof', () => {
          // Flat decks finish behind the signs. Interior ceiling and purlins
          // stop at the wall rather than extending through the fascia.
          const inset = outer ? 0.2 : 0;
          const deckInset = outer && !pitch ? 0.06 : 0;
          box(sx * centre, y + 0.09, z - sz * deckInset, length, 0.18, 3 - 2 * deckInset, p.roof, 'roof', angle);
          box(sx * 6.88, eave - 0.05, z, 0.22, 0.22, 3, frame);
          box(sx * 6.97, eave + 0.07, z, 0.055, 0.08, 3, zinc);
          if (outer) box(sx * centre, y - 0.02, sz * 5.89, length, 0.31, 0.105, frame, structure, angle);
          if (!pitch) {
            // Flat roofs have a raised parapet, coping and return at the end.
            const parapet = (x, z, w, d) => {
              box(x, eave + 0.29, z, w, 0.53, d, cladding, 'concrete');
              box(x, eave + 0.57, z, w, 0.085, d, frame);
            };
            parapet(sx * 6.79, z, 0.23, 3);
            if (outer) parapet(sx * 3.34, sz * 5.73, 6.68, 0.24);
          } else {
            if (warehouse) box(sx * 0.09, roofY(0) + 0.18, z, 0.18, 0.085, 3, zinc, 'metal', angle);
            for (let i = 0; i < 6; i++) {
              const u = run + (i + 0.5) * (end - run) / 6;
              box(sx * u, roofY(u) + 0.2, z, 0.04, 0.055, 3, p.roof, 'metal', angle);
            }
          }
          if (market) {
            // Open ridge lantern with glazing on both sides of the hall.
            const ridge = roofY(run);
            box(sx * run, ridge + 0.38, z, 0.09, 0.76, 3, p.glass, 'glass');
            for (const dz of [-1.44, 0, 1.44])
              box(sx * run, ridge + 0.38, z + dz, 0.14, 0.76, 0.12, frame, 'wood');
            box(sx * 0.53, ridge + 0.8, z, 1.06, 0.16, 3, trim, 'roof');
            if (outer) box(sx * 0.43, ridge + 0.36, sz * face, 0.86, 0.78, 0.18, cladding, 'wood');
          }
          // Pick up the suspended light brackets and ventilation grilles
          // in district-interiors at the underside of the deck.
          function hanger(u, v, bottom, width, depth) {
            const top = roofY(u) + 0.025;
            box(sx * u, (bottom + top) / 2, sz * v, width, top - bottom, depth, zinc);
          }
          if (!outer) {
            for (const u of [2.65, 4.65]) hanger(u, 2.6, 3.53, 0.034, 0.05);
            if (market || office) hanger(5.29, 2.6, 3.51, 0.57, 0.57);
          }
          if (warehouse || garage) hanger(5.92, outer ? 4.1 : 1.1, 3.28, 0.05, 0.05);
          if (office) {
            box(sx * 3.32, eave - 0.085, z - sz * inset, 6.64, 0.17, 2.98 - 2 * inset, cladding, 'concrete');
            for (const u of [1.65, 3.3, 4.95])
              box(sx * u, eave - 0.17, z - sz * inset, 0.025, 0.04, 3 - 2 * inset, zinc);
            box(sx * 3.32, eave - 0.2, z - sz * 1.46, 6.64, 0.08, 0.08, zinc);
            box(sx * 3.32, eave - 0.195, z, 1.26, 0.06, 0.58, light, 'glow');
            return;
          }

          // Purlins sit on the sloping top chord. Triangulate the web in
          // section so the diagonals meet both chords even at the ridge.
          for (const u of [1, 3.6, 6.27])
            box(sx * u, roofY(u) - 0.055, z - sz * inset, 0.1, 0.14, 3 - 2 * inset, frame, structure);
          const low = eave - (garage ? 0.78 : 0.69);
          const beam = (a, ya, b, yb, size) => {
            const dx = sx * (b - a), dy = yb - ya;
            box(sx * (a + b) / 2, (ya + yb) / 2, z, Math.hypot(dx, dy), size, 0.16,
              frame, structure, Math.atan2(dy, dx));
          };
          beam(0, low, 6.6, low, 0.135);
          beam(0, roofY(0) - 0.18, 6.6, roofY(6.6) - 0.18, 0.155);
          const node = i => i % 2 ? low : roofY(i * 1.1) - 0.18;
          for (let i = 0; i < 6; i++) beam(i * 1.1, node(i), (i + 1) * 1.1, node(i + 1), 0.085);
          beam(6.6, low, 6.6, node(6), 0.16);
          box(sx * 3.45, low - 0.1, z, 1.6, 0.12, 0.28, dark);
          box(sx * 3.45, low - 0.17, z, 1.46, 0.05, 0.19, light, 'glow');
        });
      }

      column(false);
      column(true);
      elevation(false);
      elevation(true);
      portal();
      drainage();
      roofBay(false);
      roofBay(true);

      if (office && sz < 0) {
        part('Plant screen', 'metal', 'detail', () => {
          const x = sx * 2.58;
          box(x, eave + 0.35, -2.7, 3.17, 0.34, 2.68, base, 'concrete');
          box(x, eave + 1.18, -2.7, 2.94, 1.38, 2.39, frame);
          for (let i = 0; i < 7; i++) {
            const y = eave + 0.63 + i * 0.18;
            for (const dz of [-1.2, 1.2]) box(x, y, -2.7 + dz, 2.93, 0.075, 0.12, zinc);
            box(x + sx * 1.48, y, -2.7, 0.135, 0.075, 2.44, zinc);
          }
          box(x, eave + 1.92, -2.7, 3.14, 0.14, 2.6, cladding);
          pipe(x, eave + 2.07, -2.7, 0.81, 0.18, dark);
          for (let i = 0; i < 7; i++)
            box(x + (i - 3) * 0.2, eave + 2.17, -2.7, 0.036, 0.036, 1.5, zinc);
        });
      } else if (warehouse || (garage && sz < 0)) {
        part('Roof exhaust', 'metal', 'detail', () => {
          const x = sx * (garage ? 4.8 : 2.46), z = sz * 3.2, y = roofY(x);
          const height = garage ? 1.92 : 0.65;
          box(x, y + 0.29, z, 1.18, 0.38, 1.18, frame);
          pipe(x, y + 0.4 + height / 2, z, garage ? 0.24 : 0.42, height, zinc);
          for (let i = 0; i < 3; i++)
            pipe(x, y + height + i * 0.14, z, garage ? 0.3 : 0.52, 0.055, dark);
          pipe(x, y + height + 0.44, z, garage ? 0.36 : 0.57, 0.11, zinc);
        });
      }
    }

    // Keep the entire legend readable, but detach it independently of the
    // opening. Rear signs face the opposite street.
    const front = sz > 0, tower = garage && front;
    const y = tower ? 5.28 : office ? 4.34 : lintel + (market ? 0.61 : 0.88);
    const w = front ? (office ? 5.64 : 4.62) : 3.28;
    const bg = market || garage ? trim : frame;
    api.part({ name: front ? 'Street marquee' : 'Service sign', kind: market ? 'wood' : 'metal',
      role: 'detail', zone: front ? 0 : 3 }, () => {
      if (tower) {
        box(0, 5.06, 5.58, 5.24, 1.96, 0.44, cladding, 'concrete');
        box(0, 6.03, 5.58, 5.34, 0.14, 0.5, trim);
        for (const sx of directions) {
          box(sx * 2.8, 4.97, 5.57, 0.36, 1.41, 0.51, trim);
          box(sx * 3.16, 4.87, 5.57, 0.36, 1.03, 0.51, cladding, 'concrete');
        }
      }
      for (const sx of directions)
        box(sx * w * 0.37, y, sz * 5.74, 0.105, 0.92, 0.29, dark);
      box(0, y, sz * 5.89, w + 0.14, 0.91, 0.13, garage || market ? cream : trim, structure);
      api.sign([0, y, sz * 5.98], [w, 0.78], front ? p.title : p.rear,
        bg, warehouse ? trim : cream, front ? 0 : Math.PI);
    });
  }
}
