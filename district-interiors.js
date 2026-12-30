// Furniture is drawn in metres, facing local +Z. A quarter turn puts the
// working face toward the aisle. Each placement owns exactly one burn volume.
const steel = 0xa9b5b7, iron = 0x465156, black = 0x20272b, ivory = 0xece6cf
const amber = 0xffae32, red = 0xc5412c, teal = 0x267776, wood = 0xb98251
const sides = [-1, 1]

function placements(api) {
  return (name, kind, x, z, turns, draw, role = 'prop') => {
    const yaw = turns * Math.PI / 2
    const cos = Math.round(Math.cos(yaw)), sin = Math.round(Math.sin(yaw))
    const point = (u, y, v) => [x + u * cos + v * sin, y, z + v * cos - u * sin]
    // Quarter turns let us swap box extents and keep a single rotation axis
    // for slanted parts, independent of the renderer's Euler convention.
    const box = (u, y, v, w, h, d, color, texture = 'metal', roll = 0, pitch = 0) =>
      api.box(point(u, y, v), sin ? [d, h, w] : [w, h, d], color,
        [sin * roll + cos * pitch, 0, cos * roll - sin * pitch], texture)
    const cylinder = (u, y, v, r, h, color, axis = 'y', texture = 'metal') =>
      api.cyl(point(u, y, v), r, h, color, sin && axis !== 'y' ? (axis === 'x' ? 'z' : 'x') : axis, texture)
    const sign = (u, y, v, w, h, text, bg = black, fg = ivory) =>
      api.sign(point(u, y, v), [w, h], text, bg, fg, yaw)
    const zone = (x > 0 ? 1 : 0) + (z < 0 ? 2 : 0)
    api.part({ name, kind, role, zone }, () => draw(box, cylinder, sign))
  }
}

function fixtures(put, style) {
  const industrial = style === 'warehouse' || style === 'garage'
  for (const sx of sides) for (const sz of sides) {
    put('Utility riser', 'metal', sx * 6.245, sz * 2.6, 0, b => {
      b(0, 1.77, 0, .104, 3.54, .156, iron)
      b(-sx * .177, 3.299, 0, .075, .51, .088, steel, 'metal', sx * .788)
    }, 'detail')
    put('Strip lighting', 'metal', sx * 3.65, sz * 2.6, 0, (b, c) => {
      b(.749 * sx, 3.486, 0, 3.782, .119, .154, iron)
      b(0, 3.34, 0, 2.46, .09, .41, industrial ? iron : ivory)
      for (const s of sides) {
        b(s, 3.465, 0, .04, .16, .16, steel)
        c(0, 3.27, s * .096, .046, 2.31, style === 'market' ? 0xffebbb : 0xe3f8ff, 'x', 'glow')
      }
      if (industrial) {
        c(2.27 * sx, 3.23, 0, .09, 5.2, red, 'z')
        b(2.27 * sx, 3.364, 0, .08, .166, .076, steel)
        for (const s of sides) c(2.27 * sx, 3.23, s * 1.5, .115, .11, steel, 'z')
      } else {
        b(1.64 * sx, 3.49, 0, .75, .1, .75, steel)
        for (let i = 0; i < 4; i++) b(1.64 * sx, 3.43, .21 - i * .14, .61, .025, .07, iron)
      }
    }, 'detail')
    if (industrial) put('Painted bay line', 'stone', sx * 1.72, sz * 2.61, 0, b => {
      b(0, .006, 0, .085, .01, 5.2, amber, 'plain')
      for (let i = 0; i < 5; i++) b(sx * .19, .006, sz * (i - 2), .28, .01, .068, amber, 'plain')
    }, 'detail')
  }
}

function pallet(b, y = 0) {
  for (let i = -1; i <= 1; i++) b(i * .51, y + .067, 0, .1, .134, 1, wood, 'wood')
  for (let i = -2; i <= 2; i++) b(0, y + .156, i * .211, 1.23, .044, .16, 0xd4a76e, 'wood')
}

function carton(b, x, y, z, w, h, d, color) {
  b(x, y + h / 2, z, w, h, d, color, 'plain')
  b(x, y + h + .004, z, .073, .009, d, 0xeac587, 'plain')
  b(x, y + h - .055, z + d / 2, .073, .11, .008, 0xeac587, 'plain')
  b(x - w * .24, y + h * .45, z + d / 2, .173, .103, .012, ivory, 'plain')
  b(x - w * .24, y + h * .44, z + d / 2 + .008, .125, .035, .006, iron, 'plain')
}

function warehouse(put) {
  const inks = [0x00aac8, 0xdc386f, 0xffc832, 0x313237]
  const colors = ['CYAN', 'MAGENTA', 'YELLOW', 'BLACK']
  inks.forEach((ink, i) => {
    put(`Offset press ${colors[i]}`, 'metal', -2.77, (1.5 - i) * 1.13, 1, (b, c, sign) => {
      b(0, .105, 0, 1.11, .21, 1.63, black)
      b(0, .55, 0, 1.09, .75, 1.54, teal)
      b(0, .56, .784, .89, .59, .04, 0x346360)
      for (let j = 0; j < 5; j++) b(-.16, .36 + j * .069, .811, .42, .029, .02, black)
      b(.28, .69, .819, .18, .04, .06, steel)
      b(0, 1.38, -.2, 1.04, .98, 1.07, iron)
      for (const s of sides) {
        b(s * .475, 1.39, .45, .123, 1, .72, ivory)
        b(s * .478, 1.43, .82, .09, .66, .034, steel)
        for (const y of [1.13, 1.63]) c(s * .478, y, .848, .048, .04, iron, 'z')
      }
      for (let r = 0; r < 3; r++) {
        c(0, 1.08 + r * .306, .59, .151, .842, [steel, black, ink][r], 'x')
      }
      b(0, 1.888, 0, 1.08, .195, 1.59, ivory)
      b(0, 1.977, .803, 1.02, .041, .026, amber, 'glow')
      sign(0, 1.871, .801, .91, .139, `0${i + 1} / ${colors[i]}`, ink, i === 2 ? black : ivory)
      b(0, 2.045, -.09, .95, .143, 1.03, iron)
      b(0, 2.12, -.09, .82, .02, .91, ink, 'plain')
      c(0, .928, .889, .035, 1.04, amber, 'x')
      for (const s of sides) b(s * .45, .928, .824, .055, .05, .15, iron)
      c(.288, .45, .826, .096, .04, amber, 'z')
      c(.288, .45, .875, .062, .072, red, 'z')
    }, 'objective')
  })

  for (const s of sides) {
    // Sheet piles on the infeed and delivery ends of the press.
    put(s > 0 ? 'Feeder stock' : 'Printed sheets', 'paper', -2.77, s * 2.899, 1, (b, c) => {
      pallet(b)
      for (let i = 0; i < (s > 0 ? 8 : 5); i++)
        b(0, .234 + i * .112, 0, .91, .111, .95, i % 2 ? ivory : 0xcfcbbf, 'plain')
      for (const side of sides) {
        b(side * .505, .69, 0, .061, 1.02, .89, teal)
        c(side * .505, 1.225, 0, .066, .96, steel, 'z')
      }
      if (s < 0) inks.forEach((color, i) => b(-.31 + .095 * i, .741, .356, .088, .008, .094, color, 'plain'))
    })
    for (let row = 0; row < 2; row++) {
      const bay = row + (s > 0 ? 1 : 3)
      put(`Dispatch bay ${bay}`, 'wood', 5.62, s * (1.218 + row * 2.48), -1, (b, c, sign) => {
        for (const a of sides) for (const d of sides) {
          b(a * 1.135, 1.48, d * .466, .09, 2.96, .1, 0x305775)
          b(a * 1.135, .205, d * .466, .123, .41, .132, amber)
        }
        for (let tier = 0; tier < 3; tier++) {
          const y = .22 + .93 * tier
          b(0, y - .06, 0, 2.27, .11, .967, wood, 'wood')
          b(0, y - .06, .49, 2.24, .126, .09, 0xda6328)
          for (let j = 0; j < 3; j++) {
            const k = (bay + tier * 3 + j) % 4
            if (k === 0 && tier === 2) continue
            carton(b, (j - 1) * .705, y, j % 2 ? -.026 : .046, .675, .46 + .093 * k, .8,
              [0x9e6f48, 0xc08d58, 0xcda36f, 0xb98553][k])
          }
        }
        b(0, 2.914, .477, 2.3, .105, .08, 0xda6328)
        sign(-.732, 2.91, .53, .61, .19, `BAY 0${bay}`, amber, black)
      })
    }
    put('Paper reels', 'paper', -5.42, s * 3.96, 1, (b, c) => {
      pallet(b)
      for (const a of sides) {
        const h = a === s ? 1.5 : 1.12
        c(a * .301, .18 + h / 2, 0, .296, h, ivory, 'y', 'plain')
        c(a * .301, .182 + h, 0, .11, .012, wood)
        c(a * .301, .19 + h, 0, .078, .009, black)
        for (const y of [.33, h + .03]) c(a * .301, y, 0, .3, .065, teal)
      }
    })
    put('Wrapped shipment', 'wood', 2.79, s * 3.94, -1, b => {
      pallet(b)
      for (let i = 0; i < (s > 0 ? 2 : 3); i++)
        carton(b, 0, .18 + i * .429, 0, 1.11, .426, .954, i % 2 ? 0xcca475 : wood)
    })
    put('Ink mixing bench', 'wood', -5.72, s * .94, 1, (b, c) => {
      b(0, .93, 0, 1.836, .103, .931, wood, 'wood')
      for (const a of sides) for (const d of sides) b(a * .818, .44, d * .37, .086, .88, .086, iron)
      b(0, .209, 0, 1.721, .06, .8, iron)
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * .562, ink = inks[(s > 0 ? 0 : 2) + j % 2]
        c(x, 1.246, 0, .236, .53, steel)
        c(x, 1.23, 0, .24, .291, ink)
        c(x, 1.52, 0, .253, .04, black)
        c(x, .509, 0, .236, .53, iron)
        c(x, .727, 0, .239, .056, ink)
      }
    })
  }
  put('Hand pallet truck', 'metal', 2.916, 1.524, 0, (b, c) => {
    for (const side of sides) {
      b(side * .256, .103, -.181, .176, .081, 1.469, amber)
      c(side * .256, .058, -.809, .058, .18, black, 'x')
      c(side * .105, .096, .699, .096, .097, black, 'x')
      b(side * .167, 1.231, .793, .035, .226, .046, black)
    }
    b(0, .228, .469, .71, .327, .227, amber)
    b(0, .209, .665, .359, .104, .333, iron)
    c(0, .406, .694, .09, .364, steel)
    b(0, .851, .747, .069, .607, .064, black, 'metal', 0, .156)
    for (const y of [1.128, 1.338]) c(0, y, .793, .031, .377, black, 'x')
  })
  put('Bound newsprint', 'paper', 2.916, -1.378, -1, b => {
    pallet(b)
    for (let layer = 0; layer < 3; layer++) for (const s of sides) {
      const x = s * .297, y = .331 + layer * .309
      b(x, y, 0, .584, .306, .871, ivory, 'plain')
      b(x, y + .156, 0, .502, .009, .72, 0xa9a897, 'plain')
      for (const a of sides) b(x + .159 * a, y, 0, .032, .317, .888, teal, 'plain')
      for (let j = -1; j <= 1; j++) b(x, y + j * .083, .436, .574, .014, .005, 0xb1ada4, 'plain')
    }
  })
}

function archiveRack(put, i) {
  const accent = [0x31d3c6, 0x69bafa, 0x47c797, 0x76c8f5][i]
  put(`Archive server 0${i + 1}`, 'metal', 2.51, (i - 1.5) * .849, -1, (b, c, sign) => {
    b(0, 1.024, -.055, .8, 2.048, .925, black)
    for (const s of sides) {
      b(s * .361, 1.049, .465, .081, 1.993, .164, iron)
      b(s * .361, 1.15, .551, .014, 1.64, .01, accent, 'glow')
      b(s * .401, 1.72, 0, .01, .147, .799, 0x347488)
      for (let j = 0; j < 3; j++) b(s * .403, .23 + .061 * j, 0, .012, .031, .632, iron)
    }
    b(0, 1.944, .466, .659, .195, .162, iron)
    sign(0, 1.945, .555, .57, .122, `ARC / 0${i + 1}`, black, ivory)
    b(0, 1.826, .507, .62, .027, .047, amber, 'glow')
    for (let j = 0; j < 9; j++) {
      const y = .221 + .184 * j
      b(0, y, .447, .628, .164, .101, j === 7 ? steel : 0x38464d)
      b(-.041, y, .5, .462, .108, .012, 0x131d21)
      b(-.246, y, .519, .021, .077, .038, steel)
      b(.253, y + .02, .504, .05, .019, .018, (i + j) % 5 ? accent : amber, 'glow')
      if (j === 7) for (let n = 0; n < 4; n++)
        b(-.16 + .096 * n, y, .518, .079, .047, .024, n === i ? accent : iron)
    }
    b(0, .063, .451, .704, .126, .166, black)
  }, 'objective')
}

function desk(put, x, s, i) {
  const cloth = i % 2 ? 0x385164 : 0x487a79
  const direction = s > 0 ? 0 : 2
  put('Dispatch workstation', 'wood', x, .54 * s, direction, (b, c) => {
    b(0, .764, 0, 1.824, .072, .913, 0xbb8961, 'wood')
    b(0, .712, 0, 1.783, .05, .82, iron)
    b(0, .998, -.448, 1.824, .91, .064, cloth, 'plain')
    b(0, 1.465, -.448, 1.836, .034, .07, steel)
    for (const side of sides) b(-.79, .35, .352 * side, .064, .7, .064, iron)
    b(.6, .35, 0, .48, .7, .783, steel)
    for (let j = 0; j < 3; j++) {
      b(.6, .166 + .21 * j, .4, .461, .196, .04, ivory)
      b(.6, .214 + .21 * j, .425, .211, .021, .025, iron)
    }
    // Monitor, illuminated terminal lines, keyboard and personal effects.
    b(-.137, .819, -.18, .38, .037, .249, iron)
    b(-.137, 1.007, -.23, .088, .362, .066, black)
    b(-.137, 1.201, -.179, .733, .438, .081, black)
    b(-.137, 1.208, -.134, .686, .376, .012, 0x234864)
    for (let j = 0; j < 5; j++) {
      const w = .147 + ((j + i) % 4) * .094
      b(-.429 + w / 2, 1.316 - j * .051, -.125, w, .017, .008, j ? 0x7dbfcb : ivory, 'glow')
    }
    b(-.154, .82, .21, .555, .04, .186, black)
    for (let j = 0; j < 3; j++) b(-.154, .844, .154 + j * .054, .511, .014, .029, iron)
    b(.24, .822, .223, .09, .043, .135, iron)
    c(-.696, .879, -.082, .063, .158, i % 2 ? red : ivory)
    c(-.696, .959, -.082, .05, .005, 0x492a23)
    b(.611, .86, .084, .32, .119, .446, ivory, 'plain')
    b(.59, .938, .061, .34, .04, .47, i % 2 ? teal : 0xb05d36, 'plain', .023)
    for (let j = 0; j < 2; j++)
      b(.472 + .191 * j, 1.191 + .076 * j, -.412, .162, .178, .009, j ? 0xf5db89 : ivory, 'plain')
  })
  put('Task chair', 'fabric', x - .144 * s, 1.459 * s, direction, (b, c) => {
    c(0, .275, 0, .054, .403, iron)
    for (const a of sides) {
      b(a * .224, .108, 0, .049, .051, .524, black)
      for (const d of sides) c(a * .224, .057, d * .236, .057, .045, black, 'x')
      b(a * .271, .589, 0, .048, .207, .047, iron)
      b(a * .271, .697, .031, .069, .046, .323, black)
    }
    b(0, .108, 0, .485, .053, .06, black)
    b(0, .47, 0, .519, .109, .484, cloth, 'plain')
    b(0, .76, .236, .46, .614, .096, cloth, 'plain')
    b(0, .733, .296, .091, .59, .055, black)
  })
}

function office(put) {
  for (let i = 0; i < 4; i++) {
    archiveRack(put, i)
    desk(put, i % 2 ? -3.02 : -5.014, i > 1 ? -1 : 1, i)
  }
  for (const s of sides) {
    for (let i = 0; i < 2; i++) {
      put('Personnel files', 'paper', 5.864, s * (i * 1.442 + .788), -1, (b, c) => {
        b(0, 1.062, -.27, 1.38, 2.124, .088, iron)
        for (const side of sides) b(side * .668, 1.062, 0, .046, 2.124, .57, steel)
        for (let j = 0; j < 4; j++) {
          const y = .08 + j * .504
          b(0, y, 0, 1.36, .048, .571, steel)
          for (const side of sides) {
            if (j === 3 && side === s && !i) continue
            const color = j % 2 ? 0xe8dbba : 0xc1af8f
            b(side * .319, y + .21, 0, .589, .375, .522, color, 'plain')
            b(side * .319, y + .412, 0, .611, .072, .545, ivory, 'plain')
            b(side * .319, y + .297, .264, .151, .041, .009, black)
            b(side * .319, y + .144, .264, .303, .093, .01, i ? ivory : 0x85a9b1, 'plain')
          }
        }
        b(0, 2.112, 0, 1.382, .05, .575, steel)
      })
    }
    put('Reception settee', 'fabric', -4.326, 4.73 * s, s > 0 ? 2 : 0, b => {
      b(0, .239, 0, 2.432, .272, .894, 0x633e33, 'wood')
      b(0, .632, -.371, 2.403, .883, .192, 0x97503b, 'plain')
      for (const side of sides) {
        b(side * 1.142, .48, .028, .19, .428, .85, 0xb66140, 'plain')
        for (const d of sides) b(side * 1.05, .06, d * .32, .088, .12, .089, black)
      }
      for (let j = -1; j <= 1; j++) {
        b(j * .69, .45, .116, .68, .199, .72, 0xc57550, 'plain')
        b(j * .69, .787, -.222, .68, .502, .176, 0xb66140, 'plain')
      }
    })
    put('Office palm', 'wood', -2.296, s * 4.674, 0, (b, c) => {
      c(0, .244, 0, .277, .488, 0xa55f42)
      c(0, .472, 0, .304, .088, 0xcd8058)
      c(0, .518, 0, .262, .012, 0x433933, 'y', 'plain')
      for (let j = -3; j <= 3; j++)
        b(j * .094, .991 - .056 * Math.abs(j), .178 * Math.sin(j * 2), .102, 1.058, .094,
          j % 2 ? 0x597a4a : 0x385c46, 'plain', -j * .238)
    })
    put('Document sorter', 'metal', 4.559, s * 4.59, s > 0 ? 2 : 0, (b, c, sign) => {
      b(0, .481, 0, 1.265, .962, .8, ivory)
      for (let j = 0; j < 3; j++) {
        b(0, .189 + .223 * j, .418, 1.188, .21, .048, steel)
        b(0, .249 + .223 * j, .445, .38, .045, .023, iron)
      }
      b(.433, 1.106, 0, .395, .356, .8, ivory)
      b(-.201, .985, 0, .812, .069, .773, black)
      b(-.203, 1.044, 0, .533, .053, .454, ivory, 'plain')
      b(0, 1.327, 0, 1.267, .174, .808, ivory)
      b(.028, 1.469, -.06, 1.014, .111, .588, iron)
      sign(.355, 1.336, .413, .43, .114, 'READY', black, 0x76ddb2)
    })
  }
}

function engine(put, s) {
  const label = s > 0 ? 'V8 / 01' : 'V8 / 02'
  const enamel = s > 0 ? 0xbd3823 : 0x2964a2
  put(`Test engine ${label}`, 'metal', -2.718, s * .965, 1, (b, c, sign) => {
    b(0, .085, 0, 1.758, .17, 1.353, iron)
    for (const side of sides) {
      b(side * .694, .567, 0, .122, .817, 1.086, amber)
      b(side * .694, .499, .547, .078, .457, .019, black)
      b(side * .532, 1.031, 0, .427, .154, .5, iron)
      for (const d of sides) c(side * .804, .181, d * .578, .041, .028, steel)
    }
    b(0, .914, .593, 1.7, .249, .139, black)
    b(0, 1.024, .67, 1.654, .026, .022, amber, 'glow')
    sign(0, .901, .667, .84, .16, label, black, ivory)
    for (const side of sides) {
      c(side * .63, .904, .68, .08, .064, steel, 'z')
      c(side * .63, .904, .718, .063, .014, ivory, 'z')
      b(side * .63, .914, .731, .009, .073, .012, red, 'metal', side * .7)
    }
    b(0, 1.089, -.058, .73, .306, .804, steel)
    b(0, 1.322, -.039, .84, .372, .855, enamel)
    for (const side of sides) {
      b(side * .381, 1.52, -.033, .435, .393, .957, iron, 'metal', -side * .59)
      b(side * .484, 1.678, -.033, .468, .181, .997, enamel, 'metal', -side * .59)
      for (let j = -1; j <= 1; j++)
        b(side * (.54 + .082 * j), 1.762 - j * .055, -.033, .024, .024, .903, steel, 'metal', -side * .59)
      for (let j = 0; j < 4; j++) {
        const z = -.36 + .226 * j
        c(side * .606, 1.401, z, .055, .298, 0xcf9469, 'x')
        c(side * .743, 1.288, z, .054, .293, 0xb77f59)
        c(side * .299, 1.753, z, .046, .186, black)
      }
      c(side * .743, 1.138, -.055, .085, 1.025, iron, 'z')
      c(side * .743, 1.138, .461, .064, .018, black, 'z')
    }
    for (const [x, y, r] of [[0, 1.247, .166], [-.371, 1.531, .128], [.371, 1.531, .128], [0, 1.596, .097]]) {
      c(x, y, .435, r, .144, black, 'z')
      c(x, y, .511, r * .733, .023, steel, 'z')
      c(x, y, .529, r * .327, .041, iron, 'z')
    }
    b(0, 1.718, -.04, .369, .381, .623, steel)
    c(0, 1.956, -.047, .296, .139, black)
    for (const y of [1.891, 2.025]) c(0, y, -.047, .317, .027, steel)
    c(0, 2.055, -.047, .047, .041, black)
  }, 'objective')
}

function lift(put) {
  const paint = 0xd78432
  put('Coupe body', 'metal', 4.1, .05, 0, (b, c, sign) => {
    b(0, 1.159, 0, 1.489, .24, 3.955, black)
    b(0, 1.407, 0, 1.784, .432, 4.293, paint)
    b(0, 1.655, 0, 1.811, .114, 4.214, paint)
    b(0, 1.727, 1.374, 1.542, .048, 1.407, paint)
    b(0, 1.723, -1.703, 1.577, .036, .753, paint)
    b(0, 2.288, -.304, 1.558, .091, 1.413, paint)
    b(0, 1.429, 2.154, 1.684, .284, .062, black)
    for (let i = 0; i < 5; i++) b(0, 1.341 + i * .043, 2.193, .932, .013, .024, steel)
    sign(0, 1.174, 2.216, .472, .123, 'D  472', ivory, black)
    for (const s of sides) {
      b(0, 1.184, s * 2.143, 1.853, .129, .135, steel)
      b(.616 * s, 1.482, -2.156, .424, .16, .048, red)
      b(.637 * s, 1.767, 1.374, .116, .035, 1.418, black)
      for (const x of [.57, .752]) {
        c(x * s, 1.442, 2.193, .091, .051, steel, 'z')
        c(x * s, 1.442, 2.225, .072, .023, ivory, 'z', 'glow')
      }
      b(.899 * s, 1.49, 0, .022, .06, 4.096, black)
      b(.921 * s, 1.57, -.459, .046, .046, .223, steel)
      b(.945 * s, 1.783, .455, .223, .117, .094, paint)
      b(.419 * s, 1.835, -.346, .52, .455, .205, black, 'plain')
      b(.419 * s, 2.131, -.345, .31, .15, .165, iron, 'plain')
      b(.762 * s, 1.977, -.624, .067, .562, .068, black)
      for (const d of sides)
        b(.762 * s, 1.977, -.304 + d * .841, .069, .668, .072, paint, 'metal', 0, -.536 * d)
    }
  })
  put('Coupe glazing', 'glass', 4.1, -.254, 0, b => {
    for (const s of sides) {
      b(.755 * s, 1.977, 0, .027, .553, 1.378, 0x688b9a, 'glass')
      b(0, 1.98, .841 * s, 1.478, .648, .025, 0x7ba4af, 'glass', 0, -.536 * s)
    }
  })
  for (const s of sides) {
    put('Hydraulic lift', 'metal', 4.1 + 1.592 * s, .05, 0, (b, c) => {
      b(0, .068, 0, .623, .136, .706, iron)
      b(0, 1.57, 0, .328, 3.092, .343, 0x2c6391)
      b(0, 3.129, 0, .387, .088, .382, steel)
      b(0, 1.567, .18, .152, 2.851, .036, black)
      c(0, 1.873, .206, .047, 2.26, steel)
      b(0, .939, 0, .407, .523, .471, iron)
      b(-.5 * s, .943, 0, .921, .167, .312, amber)
      b(-.929 * s, .943, 0, .227, .167, 1.658, amber)
      for (const d of sides) c(-.929 * s, 1.031, .721 * d, .104, .084, black)
      b(.19 * s, 1.518, .156, .2, .35, .171, amber)
      for (const d of sides) c(.19 * s, 1.518 + .079 * d, .249, .051, .047, d > 0 ? teal : red, 'z')
    })
    for (const d of sides) {
      put('Alloy wheel', 'rubber', 4.1 + .903 * s, .05 + d * 1.381, 0, (b, c) => {
        c(0, 1.218, 0, .394, .267, black, 'x', 'plain')
        c(s * .136, 1.218, 0, .263, .025, steel, 'x')
        c(s * .153, 1.218, 0, .22, .02, iron, 'x')
        c(s * .168, 1.218, 0, .095, .054, steel, 'x')
        for (let j = 0; j < 6; j++)
          c(s * .171, 1.218 + Math.sin(j * Math.PI / 3) * .16, Math.cos(j * Math.PI / 3) * .16, .048, .026, black, 'x')
      })
    }
  }
}

function garage(put) {
  lift(put)
  for (const s of sides) {
    engine(put, s)
    put('Rolling tool chest', 'metal', -5.664, 1.219 * s, 1, (b, c, sign) => {
      for (const a of sides) for (const d of sides) c(a * .804, .092, d * .342, .092, .066, black, 'x')
      b(0, .58, 0, 1.986, .862, .882, red)
      for (let j = 0; j < 6; j++) {
        b(0, .252 + j * .129, .45, 1.861, .113, .061, 0x922e26)
        b(0, .284 + j * .129, .493, 1.759, .028, .035, steel)
      }
      b(0, 1.057, 0, 2.024, .097, .946, wood, 'wood')
      b(0, 1.631, -.422, 1.945, 1.104, .075, iron)
      b(0, 2.185, -.351, 1.984, .063, .23, red)
      b(0, 2.147, -.289, 1.845, .024, .084, ivory, 'glow')
      for (let j = 0; j < 8; j++) {
        const x = -.833 + .141 * j
        b(x, 1.676 + j * .022, -.353, .038, .482 - j * .042, .038, steel)
        c(x, 1.947, -.352, .06, .057, steel, 'z')
        c(x, 1.947, -.319, .03, .016, iron, 'z')
      }
      sign(.529, 1.843, -.376, .609, .253, s > 0 ? 'SAE' : 'METRIC', red)
      for (let j = 0; j < 3; j++) {
        c(.32 + j * .207, 1.276, -.14, .088, .341, j === 1 ? amber : steel)
        c(.32 + j * .207, 1.474, -.14, .082, .068, black)
      }
    })
    for (let i = 0; i < 2; i++) {
      if (!i) put('Spare tires', 'rubber', -5.071, s * 4.348, 0, (b, c) => {
        for (let j = 0; j < (s > 0 ? 3 : 5); j++) {
          const y = .126 + j * .25
          c(0, y, 0, .41, .248, black, 'y', 'plain')
          for (const a of sides) c(0, y + .06 * a, 0, .416, .067, 0x32373b, 'y', 'plain')
          c(0, y + .124, 0, .264, .005, iron)
          c(0, y + .127, 0, .238, .004, 0x111518)
        }
      })
      put('Gear oil drum', 'metal', 5.631 - i * .765, s * 4.505, s > 0 ? 2 : 0, (b, c, sign) => {
        c(0, .476, 0, .345, .95, i ? red : 0x30648b)
        c(0, .474, 0, .348, .401, ivory)
        for (const y of [.035, .301, .643, .932]) c(0, y, 0, .36, .032, iron)
        c(.185, .969, 0, .058, .042, steel)
        sign(0, .474, .354, .365, .159, '80W', ivory, black)
      })
    }
    put('Compressor', 'metal', -2.719, s * 4.295, s > 0 ? 2 : 0, (b, c) => {
      for (const a of sides) {
        b(.519 * a, .125, 0, .175, .25, .658, iron)
        c(.78 * a, .5, 0, .301, .11, red, 'x')
      }
      c(0, .5, 0, .346, 1.478, red, 'x')
      b(0, .86, 0, 1.23, .113, .491, iron)
      c(-.307, 1.091, 0, .195, .571, black, 'x')
      for (let j = 0; j < 5; j++) b(.275, .954 + j * .074, 0, .368, .058, .381, steel)
      c(.653, 1.046, 0, .045, .49, 0xca8952)
      c(.652, 1.288, 0, .106, .101, iron, 'z')
      c(.652, 1.288, .054, .086, .013, ivory, 'z')
      b(.652, 1.302, .065, .012, .084, .01, red, 'metal', -.5)
    })
  }
}

const drinks = ['COLA', 'CITRUS', 'SPRING', 'BERRY']
const flavors = [0xb43429, 0xe48623, 0x277b9b, 0x854a73]

function chiller(put, i) {
  const enamel = flavors[i]
  put(`${drinks[i]} chiller`, 'metal', 2.484, (i - 1.5) * .953, -1, (b, c, sign) => {
    b(0, .185, 0, .929, .37, .902, iron)
    b(0, 1.238, -.389, .929, 1.796, .137, ivory)
    for (const s of sides) {
      b(s * .431, 1.218, 0, .072, 1.803, .897, enamel)
      b(s * .394, 1.184, .377, .023, 1.618, .043, 0xd6efff, 'glow')
    }
    for (let j = 0; j < 4; j++) b(0, .084 + j * .055, .452, .741, .026, .023, black)
    b(0, 2.11, 0, .936, .276, .923, enamel)
    b(0, 2.235, .467, .917, .033, .025, amber, 'glow')
    sign(0, 2.095, .467, .849, .182, drinks[i], enamel, ivory)
    for (let j = 0; j < 4; j++) {
      const y = .394 + j * .394
      b(0, y, .036, .818, .046, .728, steel)
      b(0, y, .407, .807, .069, .023, ivory)
      b(.22, y, .422, .109, .053, .008, amber, 'plain')
      const color = flavors[(i + (j === 1 ? 1 : 0)) % 4]
      b(0, y + .157, -.064, .722, .276, .423, color, 'plain')
      for (let k = 0; k < 3; k++) {
        if (j === 2 && k === i % 3) continue
        const x = (k - 1) * .239
        c(x, y + .161, .253, .101, .279, color)
        c(x, y + .166, .253, .103, .061, k % 2 ? ivory : 0xfcd881)
        c(x, y + .302, .253, .093, .018, steel)
      }
    }
  }, 'objective')
}

function groceries(put, i) {
  const packageColors = [0xe7a651, 0x9b392d, 0x377570, 0xe4c179, 0x577595, 0xbd7134]
  put('Pantry goods', 'paper', -5.757, (1.5 - i) * 2.392, 1, (b, c, sign) => {
    b(0, .939, -.313, 2.267, 1.878, .124, wood, 'wood')
    for (const s of sides) b(1.123 * s, .958, 0, .067, 1.916, .766, 0x765638, 'wood')
    for (let tier = 0; tier < 4; tier++) {
      const y = .145 + .437 * tier
      b(0, y, .047, 2.219, .061, .676, wood, 'wood')
      b(0, y, .392, 2.243, .064, .033, ivory)
      for (let j = 0; j < 6; j++) {
        const k = (j + i + tier * 2) % 6
        if (tier === 3 && k === 0) continue
        const x = (j - 2.5) * .353, h = .246 + (k % 3) * .052
        b(x, y + .031 + h / 2, .083, .321, h, .5, packageColors[k], 'plain')
        b(x, y + h * .726, .337, .236, .074, .012, k % 2 ? ivory : 0x683127, 'plain')
      }
    }
    b(0, 1.886, 0, 2.291, .126, .783, 0x28584a, 'wood')
    sign(0, 1.89, .403, 1.289, .228, ['COFFEE', 'GRAINS', 'PASTA', 'BAKING'][i], 0x28584a)
  })
}

function checkout(put, s) {
  put('Checkout counter', 'wood', -3.178, 4.387 * s, s > 0 ? 2 : 0, (b, c, sign) => {
    b(0, .46, 0, 2.426, .919, .91, 0x28584a, 'wood')
    b(0, .947, 0, 2.523, .108, 1.067, steel)
    b(.418, 1.014, 0, 1.489, .034, .81, black, 'plain')
    for (const a of sides) c(.417, 1.048, a * .433, .028, 1.52, steel, 'x')
    b(-.769, 1.128, 0, .614, .251, .666, ivory)
    b(-.769, 1.129, .338, .568, .113, .04, iron)
    b(-.769, 1.397, -.156, .101, .289, .099, black)
    b(-.769, 1.542, -.126, .522, .295, .095, black)
    sign(-.769, 1.546, -.074, .475, .234, '0.00', black, 0x9aeabe)
    for (let j = 0; j < 4; j++)
      b(-.769, 1.273, .024 + j * .078, .449, .039, .047, j ? iron : steel)
    b(1.023, 1.808, -.466, .057, 1.635, .057, steel)
    b(1.023, 2.469, -.466, .324, .337, .135, amber, 'glow')
    sign(1.023, 2.469, -.39, .302, .312, s > 0 ? '1' : '2', amber, black)
    sign(0, .544, .464, 1.794, .342, 'CHECKOUT', 0x28584a)
  })
}

function market(put) {
  for (let i = 0; i < 4; i++) {
    chiller(put, i)
    groceries(put, i)
  }
  for (const s of sides) {
    checkout(put, s)
    put('Orchard display', 'wood', -2.747, 1.197 * s, 1, (b, c, sign) => {
      b(0, .459, 0, 2.094, .918, .996, 0x896041, 'wood')
      for (let i = 0; i < 5; i++) b(0, .132 + i * .18, .497, 2.122, .154, .041, wood, 'wood')
      for (const side of sides) {
        b(side * 1.039, .942, 0, .077, .287, 1.08, wood, 'wood')
        b(0, .972, .499 * side, 2.126, .155, .059, 0xd3a570, 'wood')
      }
      b(0, .978, 0, .059, .212, .994, wood, 'wood')
      const produce = s > 0 ? [0xae3021, 0x8fba44] : [0xeb7926, 0xf5c54c]
      for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++)
        c((i - 3.5) * .246, 1.019 + .019 * ((i + j) % 3), (j - 1.5) * .224, .11, .2,
          produce[i < 4 ? 0 : 1], 'y', 'plain')
      sign(0, .686, .531, 1.458, .263, s > 0 ? 'APPLES' : 'CITRUS', 0x244135)
    })
    for (let row = 0; row < 2; row++) {
      put('Frozen goods', 'metal', 5.616, s * (1.193 + 2.389 * row), -1, (b, c, sign) => {
        b(0, .505, 0, 2.268, 1.009, 1.028, ivory)
        b(0, .141, 0, 2.277, .19, 1.045, iron)
        b(0, .77, .522, 2.269, .284, .035, 0x3c7e97)
        sign(0, .776, .544, 1.016, .21, row ? 'ICE CREAM' : 'FROZEN', 0x3c7e97)
        b(0, 1.032, 0, 2.305, .07, 1.064, steel)
        for (const a of sides) {
          b(a * .554, 1.072, 0, 1.047, .024, .921, 0x6998a2, 'plain')
          b(a * .172, 1.105, 0, .055, .064, .356, ivory)
        }
      })
    }
  }
}

function storage(put) {
  // Two lanes of independently combustible cargo. Reverse the rack layout
  // across the aisle so the labels face the centre from both sides.
  for(const s of sides)for(let i=0;i<4;i++){
    const lot=(s<0?1:5)+i
    const z=(1.5-i)*2.45
    put(`Cargo lot ${lot}`,i%2?'wood':'paper',s*2.95,z,-s,(b,c,sign)=>{
      pallet(b)
      for(let level=0;level<3;level++){
        const y=.18+.59*level
        if(i%2){
          b(0,y+.29,0,1.17,.574,.96,wood,'wood')
          for(const end of sides)b(end*.43,y+.29,.49,.07,.575,.048,iron)
        }else for(const end of sides)carton(b,end*.3,y,0,.59,.577,.95,level===1?0xac6847:0xcc9756)
      }
      sign(0,1.17,.52,.69,.24,`LOT 0${lot}`,black,amber)
      for(const a of sides)b(a*.564,1.06,.508,.041,1.78,.035,amber)
    },'objective')
    put(`Cable drum ${lot}`,'rubber',s*5.29,z,-s,(b,c)=>{
      for(const a of sides){
        c(0,.88,a*.55,.88,.085,wood,'z','wood')
        c(0,.88,a*.6,.243,.043,iron,'z')
        c(0,.88,a*.627,.11,.027,black,'z')
        b(a*.6,.09,0,.31,.18,1.24,wood,'wood')
      }
      for(let j=0;j<11;j++)c(0,.88,(j-5)*.092,.65,.089,j%2?black:iron,'z')
    })
  }
}

function pressureCells(put){
  for(const s of sides){
    put('Empty tank','metal',s*7.78,5.26,0,(b,c,sign)=>{
      b(0,.1,0,1.15,.2,1.15,iron)
      c(0,.96,0,.51,1.57,0xe33818)
      for(const y of [.27,.61,1.31,1.66])c(0,y,0,.535,.084,y<.3||y>1.6?iron:amber)
      c(0,1.76,0,.41,.072,steel)
      c(0,1.87,0,.083,.23,iron)
      c(0,1.99,0,.19,.055,red)
      for(const a of sides){
        b(a*.44,1.88,0,.061,.28,.22,iron)
        b(a*.41,.97,.328,.064,.55,.055,amber,'glow')
      }
      b(0,2.03,0,.925,.065,.22,iron)
      sign(0,.97,.529,.69,.37,'EMPTY',black,amber)
    },'cell')
  }
}

const interiors = { warehouse, office, garage, market, storage, service:garage }

export function furnish(api, style) {
  const put = placements(api)
  fixtures(put, style==='storage'?'warehouse':style==='service'?'garage':style)
  if(style==='service'){
    garage((name,kind,x,z,turns,draw,role)=>{
      if(role!=='objective')return put(name,kind,x,z,turns,draw,role)
      put('Spare tyres','rubber',x,z,turns,(b,c)=>{
        for(let i=0;i<5;i++){
          c(0,.18+i*.36,0,.595,.342,black)
          for(const h of [-.07,.07])c(0,.18+i*.36+h,0,.608,.041,iron)
        }
        c(0,1.8,0,.33,.043,steel)
        c(0,1.83,0,.16,.024,black)
      })
    })
  }else interiors[style](put)
  pressureCells(put)
}
