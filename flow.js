import * as THREE from 'three/webgpu'
import { cameraViewMatrix, mix, smoothstep, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl'

// A local vertical slice per emitter keeps the roots attached during camera
// orbits, even for fires on opposite sides of the target. Units: cells/tick.
const W = 32, H = 56, N = W * H, COLUMNS = 8
const HZ = 30, SCALE = 20, ROOT = 3.5
const field = () => new Float32Array(N)
const state = () => ({ u: field(), v: field(), heat: field(), fuel: field(), soot: field() })

// Width, vapor release, jet speed, fluctuation rate. The soot yield comes
// from the same material table as the large suspended smoke particles.
const combustion = {
  wood:    [1, 1, 1, 1],
  paper:   [0.87, 1.12, 1.19, 1.51],
  fabric:  [1.23, 1.04, 0.9, 1.24],
  rubber:  [1.18, 1.24, 0.8, 0.64],
  glass:   [0.72, 0.73, 1.25, 1.83],
  metal:   [0.79, 0.85, 1.13, 1.48],
  crystal: [0.92, 1.16, 1.32, 1.31],
  stone:   [1.09, 0.71, 0.76, 0.89],
}

function inject(sheet, time, gust) {
  const { u, v, heat, fuel } = sheet.flow
  const [spread, release, speed, rate] = combustion[sheet.kind] || combustion.wood
  // Start as a slender jet before fire spreads across the patch of fuel.
  sheet.ignition = Math.min(1, sheet.ignition + 0.1)
  const width = spread * (0.45 + sheet.ignition * 0.55)
  const t = time * rate, s = sheet.seed
  const surge = 1 + 0.19 * Math.sin(t * 6 + s) + 0.13 * Math.sin(t * 11.7 - s)
  // Overlapping jets oscillate independently. Their shear seeds alternating
  // vortices which travel up the sheet and fold the flame front.
  for (let j = -1; j <= 1; j++) {
    const phase = s + j * 2.1 + t * (10 + j * 3.7)
    const pulse = 0.76 + Math.sin(phase) * 0.28 + Math.cos(1.83 * phase) * 0.16
    const cx = (W - 1) / 2 + (j * 3.3 + Math.sin(phase * 0.77) * 1.5) * width
    const radius = (j ? 3.4 : 4.1) * width
    const push = Math.cos(phase) * 0.92 + 0.35 * Math.sin(t * 5 + s) + gust * 0.34
    const lift = speed * (0.72 + pulse) * surge * (j ? 0.76 : 1) + sheet.draft * 0.31
    for (let y = 1; y <= 7; y++) {
      for (let x = Math.ceil(cx - radius); x <= cx + radius; x++) {
        const d = 1 - ((x - cx) / radius) ** 2 - ((y - ROOT) / 3.7) ** 2
        if (d <= 0) continue
        const i = y * W + x
        const f = d * pulse * release * surge * sheet.strength
        fuel[i] = Math.min(1.18, fuel[i] + f * 0.78)
        heat[i] = Math.min(1.28, heat[i] + f)
        u[i] += (push - u[i]) * d * 0.65
        v[i] += (lift - v[i]) * d * 0.72
      }
    }
  }
}

function sample(a, i, x, y) {
  const b = a[i] + x * (a[i + 1] - a[i])
  return b + y * (a[i + W] + x * (a[i + W + 1] - a[i + W]) - b)
}

// Semi-Lagrangian backtrace. All five fields share the same four taps.
// Keep ghost cells empty for fresh air entering through the open edges.
function advect(src, dst, yieldSoot) {
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) {
      const px = Math.max(0, Math.min(W - 1.001, x - src.u[i]))
      const py = Math.max(0, Math.min(H - 1.001, y - src.v[i]))
      const j = (py | 0) * W + (px | 0)
      const a = px - (px | 0), b = py - (py | 0)
      const h = sample(src.heat, j, a, b)
      const f = sample(src.fuel, j, a, b)
      const burn = Math.min(f, h * 0.13, 0.09)
      dst.fuel[i] = (f - burn) * 0.98
      dst.heat[i] = Math.max(0, h * 0.914 - 0.021 + burn * 0.74)
      dst.soot[i] = Math.min(1.7, sample(src.soot, j, a, b) * 0.969 + burn * yieldSoot)
      dst.u[i] = sample(src.u, j, a, b) * 0.947
      dst.v[i] = sample(src.v, j, a, b) * 0.91 + 0.055 + h * 0.164 - dst.soot[i] * 0.009
    }
  }
}

function project({ u, v }, { curl, div, p, q }) {
  for (let y = 1; y < H - 1; y++) {
    for (let i = y * W + 1; i < (y + 1) * W - 1; i++) {
      curl[i] = 0.5 * (v[i + 1] - v[i - 1] - u[i + W] + u[i - W])
    }
  }
  // Vorticity confinement counters numerical diffusion on the coarse grid.
  for (let y = 1; y < H - 1; y++) {
    for (let i = y * W + 1; i < (y + 1) * W - 1; i++) {
      const dx = Math.abs(curl[i + 1]) - Math.abs(curl[i - 1])
      const dy = Math.abs(curl[i + W]) - Math.abs(curl[i - W])
      const k = 0.29 * curl[i] / Math.sqrt(dx * dx + dy * dy + 0.0001)
      u[i] += dy * k
      v[i] -= dx * k
    }
  }
  for (let y = 1; y < H - 1; y++) {
    for (let i = y * W + 1; i < (y + 1) * W - 1; i++) {
      div[i] = 0.5 * (u[i + 1] - u[i - 1] + v[i + W] - v[i - W])
      p[i] = -0.25 * div[i]
    }
  }
  // A short pressure solve removes small-scale divergence but allows hot
  // gases to expand. The scratch buffers are shared by every live slice.
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 1; y < H - 1; y++) {
      for (let i = y * W + 1; i < (y + 1) * W - 1; i++) {
        q[i] = (p[i - 1] + p[i + 1] + p[i - W] + p[i + W] - div[i]) * 0.25
      }
    }
    const swap = p
    p = q
    q = swap
  }
  for (let y = 1; y < H - 1; y++) {
    for (let i = y * W + 1; i < (y + 1) * W - 1; i++) {
      u[i] -= 0.5 * (p[i + 1] - p[i - 1])
      v[i] -= 0.5 * (p[i + W] - p[i - W])
    }
  }
}

function pack(sheet, pixels) {
  const { heat, fuel, soot } = sheet.flow
  const ox = (sheet.id % COLUMNS) * W, oy = Math.floor(sheet.id / COLUMNS) * H
  for (let y = 0; y < H; y++) {
    let k = ((oy + y) * COLUMNS * W + ox) * 4
    for (let i = y * W; i < (y + 1) * W; i++, k += 4) {
      pixels[k + 2] = sheet.fresh ? 0 : pixels[k]
      pixels[k + 3] = sheet.fresh ? 0 : pixels[k + 1]
      pixels[k] = Math.min(255, heat[i] * 153 + fuel[i] * 36)
      pixels[k + 1] = Math.min(255, soot[i] * 185)
    }
  }
  sheet.fresh = false
}

export function createFlow(capacity, map, clock, wind) {
  const rows = Math.ceil(capacity / COLUMNS)
  const pixels = new Uint8Array(N * COLUMNS * rows * 4)
  const atlas = new THREE.DataTexture(pixels, W * COLUMNS, H * rows)
  atlas.magFilter = atlas.minFilter = THREE.LinearFilter
  const blend = uniform(0)
  const scratch = { curl: field(), div: field(), p: field(), q: field() }
  let temp = state(), ticks = 0
  const sheets = Array.from({ length: capacity }, (_, id) => ({
    id, pos: new THREE.Vector3(), color: new THREE.Color(), idle: Infinity,
  }))

  // Callers can reorder sources as the nearest visible pieces change.
  // Match before recycling slots so newly lit pieces never steal a live fire.
  function match(sources, count, dt) {
    for (const sheet of sheets) sheet.active = false
    for (let i = 0; i < count; i++) {
      const src = sources[i]
      src.sheet = null
      let best = 0.45 ** 2
      for (const sheet of sheets) {
        if (sheet.active || sheet.idle >= 1 || sheet.kind !== src.kind) continue
        const d = sheet.pos.distanceToSquared(src.pos)
        if (d < best) {
          src.sheet = sheet
          best = d
        }
      }
      if (src.sheet) src.sheet.active = true
    }
    for (let i = 0; i < count; i++) {
      const src = sources[i]
      let sheet = src.sheet
      if (!sheet) {
        for (const slot of sheets) {
          if (!slot.active && (!sheet || slot.idle > sheet.idle)) sheet = slot
        }
        sheet.active = sheet.fresh = true
        sheet.seed = Math.random() * 31
        sheet.size = src.size
        sheet.ignition = 0
        sheet.flow ??= state()
        for (const a of Object.values(sheet.flow)) a.fill(0)
        // Give a new flame an initial rising column to advect into.
        for (let y = 1; y < H / 2; y++) {
          for (let x = 1; x < W - 1; x++) {
            sheet.flow.v[y * W + x] = Math.max(0, 1.58 - Math.abs(x - W / 2) * 0.16)
          }
        }
      }
      sheet.pos.copy(src.pos)
      sheet.color.copy(src.color)
      sheet.size += (src.size - sheet.size) * (1 - Math.exp(-dt * 14))
      sheet.kind = src.kind
      sheet.soot = src.soot
      sheet.idle = 0
      let nearby = 0
      for (let j = 0; j < count; j++) {
        if (j !== i) nearby += sources[j].size / (1 + 4 * src.pos.distanceToSquared(sources[j].pos))
      }
      sheet.draft = Math.min(1, nearby * 0.31)
      sheet.strength = Math.min(1.28, 0.68 + src.size * 0.32 + sheet.draft * 0.18)
    }
  }

  function update(sources, count, dt, batch) {
    match(sources, count, dt)
    ticks += Math.min(dt * HZ, 2)
    const steps = Math.floor(ticks)
    ticks -= steps
    blend.value = ticks
    let dirty = false
    for (const sheet of sheets) {
      if (!sheet.active) sheet.idle += dt
      if (sheet.idle >= 1) continue
      for (let i = steps; i > 0; i--) {
        advect(sheet.flow, temp, sheet.soot)
        const old = sheet.flow
        sheet.flow = temp
        temp = old
        if (sheet.active) inject(sheet, clock.value - (i - 1 + ticks) / HZ, wind.value.x)
        project(sheet.flow, scratch)
        pack(sheet, pixels)
        dirty = true
      }
      if (sheet.fresh) continue
      const { x, y, z } = sheet.pos
      const unit = sheet.size / SCALE
      batch.add(x, y, z, W * unit, H * unit,
        0, sheet.id, sheet.color, Math.min(1, 3 * (1 - sheet.idle)))
    }
    if (dirty) atlas.needsUpdate = true
  }

  function clear() {
    ticks = 0
    for (const sheet of sheets) sheet.idle = Infinity
  }

  function shade(tint, id) {
    const y = uv().y
    // Perspective interpolation can leave the index just below a row boundary.
    const slot = id.add(0.5).floor()
    const tile = vec2(slot.mod(COLUMNS), slot.div(COLUMNS).floor())
    const breeze = cameraViewMatrix.mul(vec4(wind, 0)).x
    const p = uv().mul(vec2(0.93, 1.13)).add(id.mul(0.317))
    const large = texture(map, p.sub(vec2(0, clock.mul(0.61)))).rg.sub(0.5)
    const fold = texture(map, p.add(large.mul(0.2)).sub(vec2(0, clock.mul(0.84))))
    const fine = texture(map, p.mul(vec2(2.7, 1.42)).add(fold.rg.mul(0.26)).sub(vec2(0, clock.mul(1.22))))
    const ripple = large.mul(0.11).add(fold.rg.sub(0.5).mul(0.14)).add(fine.rg.sub(0.5).mul(0.053))
    const offset = ripple.mul(vec2(1, 0.55)).mul(y.mul(1.31).add(0.54))
    const lean = breeze.mul(y.mul(y)).mul(0.58)
    const coord = uv().add(offset).sub(vec2(lean, 0)).clamp(vec2(0.5 / W, 0.5 / H), vec2(1 - 0.5 / W, 1 - 0.5 / H))
    const cell = texture(atlas, tile.add(coord).div(vec2(COLUMNS, rows)))
    const fluid = mix(cell.ba, cell.rg, blend)
    const grain = fold.b.sub(0.5).mul(0.89).add(fine.b.sub(0.5).mul(0.66))
    const heat = fluid.x.mul(grain.add(0.84)).add(grain.mul(fluid.x.min(0.19)))
    const flame = smoothstep(0.05, 0.32, heat)
    const density = fluid.y.mul(grain.mul(1.6).add(1.23)).saturate()
    const fuel = tint.rgb
    const red = fuel.mul(fuel).mul(0.65)
    const hot = mix(red, fuel.mul(1.94), smoothstep(0.14, 0.41, heat))
    const yellow = mix(hot, fuel.sqrt().mul(2.06), smoothstep(0.38, 0.7, heat))
    const core = mix(yellow, fuel.add(0.37).mul(3.2), smoothstep(0.69, 1.05, heat))
    const rim = fold.g.mul(0.72).add(fine.b.mul(0.55))
    const ash = vec3(0.048, 0.046, 0.055).mul(rim.mul(rim)).mul(density.mul(-0.8).add(1))
    const below = texture(atlas, tile.add(vec2(coord.x, coord.y.sub(0.14).max(0.5 / H))).div(vec2(COLUMNS, rows)))
    const smoke = ash.add(fuel.mul(mix(below.b, below.r, blend).mul(0.69).add(fluid.x.mul(0.66))))
    const alpha = mix(density.mul(0.68), 0.94, flame).mul(tint.a)
    const edge = smoothstep(0, 0.075, y).mul(smoothstep(0.8, 1, y).oneMinus())
      .mul(smoothstep(0, 0.09, uv().x.min(uv().x.oneMinus())))
    return vec4(mix(smoke, core, flame), alpha.mul(edge))
  }

  return { shade, update, clear, pivot: (ROOT + 0.5) / H }
}
