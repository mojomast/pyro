"""Headless Blender modeling helpers. Input coordinates are Y-up, +Z facing the player."""
import math
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector as V, Matrix, Euler
from mathutils.bvhtree import BVHTree

_parts = []
_identity = (0, 0, 0)
_axes = {axis: V(vec) for axis, vec in zip('xyz', [(1, 0, 0), (0, 1, 0), (0, 0, 1)])}
_to_blender = Matrix.Rotation(math.pi / 2, 3, 'X')


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _parts.clear()


def part(name, kind, inside=True, **extras):
    assert kind in ('wood', 'paper', 'fabric', 'metal', 'stone', 'glass', 'rubber', 'crystal'), kind
    _parts.append((name, {'kind': kind, 'inside': bool(inside), **extras}, [], [], [], [], []))


def _emit(verts, faces, color, smooth=False, uvs=None):
    _, _, points, indices, colors, normals, texcoords = _parts[-1]
    start = len(points)
    points.extend(_to_blender @ p for p in verts)
    rgb = tuple(((int(color) >> i & 255) / 255) ** 2.2 for i in (16, 8, 0))
    colors.extend([rgb] * len(verts))
    for i, face in enumerate(faces):
        indices.append(tuple(start + j for j in face))
        normals.append(smooth if isinstance(smooth, bool) else smooth[i])
        if uvs:
            texcoords.extend(uvs[i])


def _primitive(bm, center, color, rot, bevel, axis=None, size=None):
    if bevel:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2 if size else 1,
                        affect='EDGES', clamp_overlap=True)
    bm.normal_update()
    bm.verts.index_update()
    rotation = Euler(rot, 'XYZ').to_matrix()
    if axis:
        rotation = rotation @ _axes['z'].rotation_difference(_axes[axis]).to_matrix()
    origin = V(center)
    uv = []
    if size:
        for face in bm.faces:
            a, b = ((0, 1) if abs(face.normal.z) > .6 else
                    (0, 2) if abs(face.normal.y) > .6 else (2, 1))
            uv.append([(.5 + v.co[a]/size[a], .5 + v.co[b]/size[b]) for v in face.verts])
    _emit([rotation @ v.co + origin for v in bm.verts],
          [[v.index for v in f.verts] for f in bm.faces], color,
          [bool(axis and abs(f.normal.z) < .01) for f in bm.faces], uv)
    bm.free()


def box(center, size, color, bevel=0, rot=_identity):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=V(size), verts=list(bm.verts))
    _primitive(bm, center, color, rot, bevel, size=size if _parts[-1][1].get('plank') else None)


def cyl(center, radius, height, color, axis='y', n=16, bevel=0, rot=_identity):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=n, radius1=radius,
                          radius2=radius, depth=height)
    _primitive(bm, center, color, rot, bevel, axis)


def ball(center, radii, color, n=12):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=max(n//2, 4), radius=1)
    bmesh.ops.scale(bm, vec=V(radii), verts=list(bm.verts))
    bm.verts.index_update()
    _emit([v.co + V(center) for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], color, True)
    bm.free()


def tube(points, radius, color, n=6, closed=False):
    """Transport the circular profile along bends without twisting its normals."""
    pts = [V(p) for p in points]
    verts, faces = [], []
    normal = None
    for i, p in enumerate(pts):
        delta = pts[(i+1) % len(pts)] - pts[i-1]
        if not closed and i == 0:
            delta = pts[1] - p
        if not closed and i == len(pts)-1:
            delta = p - pts[-2]
        delta.normalize()
        normal = delta.orthogonal() if normal is None else normal - delta * delta.dot(normal)
        if normal.length < .001:
            normal = delta.orthogonal()
        normal.normalize()
        tangent = delta.cross(normal)
        for j in range(n):
            a = j * math.tau / n
            verts.append(p + (normal * math.cos(a) + tangent * math.sin(a)) * radius)
            if i or closed:
                end, start = i*n, ((i-1) % len(pts))*n
                k = (j+1) % n
                faces.append((start+j, start+k, end+k, end+j))
    _emit(verts, faces, color, True)


def torus(center, radius, minor, color, axis='y', n=24, rot=_identity):
    matrix = Euler(rot, 'XYZ').to_matrix() @ _axes['z'].rotation_difference(_axes[axis]).to_matrix()
    points = [V(center) + matrix @ V((math.cos(i*math.tau/n)*radius, math.sin(i*math.tau/n)*radius, 0))
              for i in range(n)]
    tube(points, minor, color, n=8, closed=True)


def _bake(mesh, colors):
    # Short rays bake contact shadows only within each movable assembly. Baking
    # neighbors would leave phantom shadows after the outer panels fall away.
    bvh = BVHTree.FromPolygons([v.co for v in mesh.vertices], [p.vertices[:] for p in mesh.polygons])
    attribute = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
    for v, rgb in zip(mesh.vertices, colors):
        normal = v.normal
        p = v.co + .0025 * normal
        side = normal.orthogonal().normalized()
        up = normal.cross(side)
        blocked = 0
        for j in range(6):
            angle = j * math.tau/6
            ray = normal * .65 + side * math.cos(angle) + up * math.sin(angle)
            distance = bvh.ray_cast(p, ray, .16)[3]
            if distance is not None:
                blocked += (1-distance/.16) * .104
        attribute.data[v.index].color = (*(c * (1-blocked) for c in rgb), 1)


def export(path):
    count = 0
    for name, props, points, faces, colors, smooth, uv in _parts:
        assert points and faces, name
        center = V([(min(a)+max(a))*.5 for a in zip(*points)])
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([p-center for p in points], [], faces)
        mesh.polygons.foreach_set('use_smooth', smooth)
        if uv:
            layer = mesh.uv_layers.new()
            layer.data.foreach_set('uv', [value for pair in uv for value in pair])
        mesh.update()
        count += sum(len(p.vertices)-2 for p in mesh.polygons)
        _bake(mesh, colors)
        obj = bpy.data.objects.new(name, mesh)
        obj.location = center
        for key, value in props.items():
            obj[key] = value
        bpy.context.collection.objects.link(obj)
    Path(path).parent.mkdir(exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_yup=True,
                             export_extras=True, export_vertex_color='ACTIVE',
                             export_active_vertex_color_when_no_material=True,
                             export_animations=False, export_cameras=False, export_lights=False)
    print(f'Generated {path}: {len(_parts)} pieces, {count:,} triangles')
