"""Run: blender --background --factory-startup --python-exit-code 1 --python build_assets.py [-- 0 2 ...]"""
from pathlib import Path
import importlib
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
import kit

targets = map(int, sys.argv[sys.argv.index('--')+1:]) if '--' in sys.argv else range(10)
for index in targets:
    kit.reset()
    module = 'cargo' if index == 0 else ('interiors_a', 'interiors_b', 'interiors_c')[(index-1)//3]
    importlib.import_module(module).build(index)
    temporary = ROOT / 'models' / f'raw-{index}.glb'
    output = temporary.with_name(f'target-{index}.glb')
    kit.export(temporary)
    # Keep each destruction pivot, material type, interior flag, UV and vertex AO.
    subprocess.run(['node', ROOT / 'node_modules' / 'gltfpack' / 'cli.js', '-i', temporary,
                    '-o', output, '-kn', '-ke', '-kv', '-vpf', '-vtf', '-vnf', '-cc'], check=True)
    temporary.unlink()
    print('Packed', output.name, output.stat().st_size, 'bytes')
