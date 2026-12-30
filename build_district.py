"""Bake the district building recipes with Blender in background mode."""
import json
from pathlib import Path
import subprocess
import sys
from mathutils import Vector as V, Matrix

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
import kit

TILES = ['plain', 'wood', 'metal', 'brick', 'concrete', 'glass', 'roof', 'glow']
signs = []


def sign(p):
    key = [p['text'], p['background'], p['color']]
    if key not in signs:
        signs.append(key)
    i = signs.index(key)
    assert i < 128, 'Sign atlas full'
    x, y = i % 4, i // 4
    rot = Matrix.Rotation(p['yaw'], 3, 'Y')
    w, h = p['size']
    corners = [(0, 0), (1, 0), (1, 1), (0, 1)]
    pts = [V(p['pos']) + rot @ V(((u-.5)*w, (v-.5)*h, .002)) for u, v in corners]
    uv = [((x+.01+u*.98)/4, .5-(y+.96-v*.92)/64) for u, v in corners]
    kit._emit(pts, [(0, 1, 2, 3)], 0xffffff, uvs=[uv])
    return [i, *key]


def primitive(p):
    _, _, points, faces, _, _, uv = kit._parts[-1]
    start = len(faces)
    if p['shape'] == 'box':
        size = p['size']
        bevel = min(.025, min(size)*.12) if min(size) > .09 and max(size) > .45 else 0
        kit.box(p['pos'], size, p['color'], bevel, p['rot'])
    else:
        kit.cyl(p['pos'], p['radius'], p['height'], p['color'], p['axis'],
                n=16 if p['radius'] > .12 else 8)
    tile = TILES.index(p['texture'])
    # Project on the dominant plane, retaining a small mip-safe margin.
    for face in faces[start:]:
        verts = [points[i] for i in face]
        n = (verts[1]-verts[0]).cross(verts[2]-verts[0])
        a, b = (1, 2) if abs(n.x) > max(abs(n.y), abs(n.z)) else (
            (0, 2) if abs(n.y) > abs(n.z) else (0, 1))
        lo, hi = [list(map(fn, zip(*verts))) for fn in (min, max)]
        for v in verts:
            u = (v[a]-lo[a])/max(.001, hi[a]-lo[a])
            t = (v[b]-lo[b])/max(.001, hi[b]-lo[b])
            uv.append(((tile % 4+.01+u*.98)/4, 1-(tile//4+.99-t*.98)/4))


plans = json.loads(subprocess.check_output(['node', ROOT / 'district-plan.js']))
for style, parts in plans.items():
    kit.reset()
    for i, spec in enumerate(parts):
        kit.part(spec['name'], spec['kind'], spec['role'] in ('prop', 'objective'),
                 role=spec['role'], zone=spec['zone'], serial=i)
        labels = []
        for p in spec['primitives']:
            if p['shape'] == 'sign':
                labels.append(sign(p))
            else:
                primitive(p)
        if labels:
            kit._parts[-1][1]['labels'] = json.dumps(labels)
    raw = ROOT / 'models' / f'raw-{style}.glb'
    kit.export(raw)
    output = raw.with_name(f'building-{style}.glb')
    subprocess.run(['node', ROOT / 'node_modules' / 'gltfpack' / 'cli.js', '-i', raw,
                    '-o', output, '-kn', '-ke', '-kv', '-vpf', '-vtf', '-vnf', '-cc'], check=True)
    raw.unlink()
    print('Packed', output.name, output.stat().st_size, 'bytes')
