"""Blender batch exporter for Heavy Works. Coordinates use kit's Y-up convention."""
import importlib
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
import kit


def part(key, name, kind, role, zone, rests='', mass=6):
    kit.part(name, kind, False, key=key, role=role, zone=zone, rests=rests,
             mass=float(mass), serial=len(kit._parts))


def check_graph():
    graph = {}
    for name, props, *_ in kit._parts:
        key = props['key']
        assert key and key not in graph and ',' not in key, name
        assert props['mass'] > 0 and props['zone'] in range(4), name
        graph[key] = set(filter(None, map(str.strip, props['rests'].split(','))))
    while graph:
        ready = {key for key, parents in graph.items() if not parents}
        assert ready, f'Cycle or missing load path: {graph}'
        graph = {k: v - ready for k, v in graph.items() if k not in ready}


def project():
    # Tiled weathering stays in object space after the frame separates.
    for _, props, points, faces, _, _, uv in kit._parts:
        tile = {'wood': 1, 'metal': 2, 'stone': 4, 'glass': 5}.get(props['kind'], 0)
        uv.clear()
        for face in faces:
            v = [points[i] for i in face]
            normal = (v[1]-v[0]).cross(v[2]-v[0])
            drop = max(range(3), key=lambda axis: abs(normal[axis]))
            a, b = [axis for axis in range(3) if axis != drop]
            lo, hi = [list(map(fn, zip(*v))) for fn in (min, max)]
            for p in v:
                u = (p[a]-lo[a])/max(.001, hi[a]-lo[a])
                t = (p[b]-lo[b])/max(.001, hi[b]-lo[b])
                uv.append(((tile % 4+.01+u*.98)/4, 1-(tile//4+.99-t*.98)/4))


styles = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['bridge', 'refinery']
for style in styles:
    assert style in ('bridge', 'refinery')
    kit.reset()
    importlib.import_module(style).build(part)
    check_graph()
    project()
    raw = ROOT / 'models' / f'raw-{style}.glb'
    kit.export(raw)
    output = raw.with_name(f'building-{style}.glb')
    subprocess.run(['node', ROOT / 'node_modules' / 'gltfpack' / 'cli.js', '-i', raw,
                    '-o', output, '-kn', '-ke', '-kv', '-vpf', '-vtf', '-vnf', '-cc'], check=True)
    raw.unlink()
    print('Packed', output.name, output.stat().st_size, 'bytes')
