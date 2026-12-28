"""Turns the procedural creatures of creatures.py into light 3D meshes with baked textures.
usage: python3 export3d.py -- NAME TEXTURESIZE SPP
build.py expects all seven in out3d/:  horror 2048 20, maw 1536 24, blade 1280 28,
squid 1280 28, puffer 768 32, shrimp 640 32, prism 512 40"""
import bpy, sys, os, json, math, time
import numpy as np
from mathutils import Vector
NAME, TS, SPP = sys.argv[sys.argv.index('--') + 1], int(sys.argv[-2]), int(sys.argv[-1])
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/out3d'; os.makedirs(OUT, exist_ok=True)
src = open(os.path.join(HERE, 'creatures.py')).read()
src = src.split("# ------------------------------------------------------------------ camera, light, render")[0]
def rep(a, b):
    global src
    assert src.count(a) == 1, a
    src = src.replace(a, b)
rep("m2 = N(nt, 'ShaderNodeMixShader'); L(a, m2.inputs[0])", "ALPHA[m.name] = a; OPAQUE[m.name] = m1.outputs[0]; m2 = N(nt, 'ShaderNodeMixShader'); L(a, m2.inputs[0])")
LODK = .72 if NAME in ('prism', 'shrimp') else 1.0
rep("# ------------------------------------------------------------------ the creatures", f'''
ALPHA, OPAQUE, PROFILES = {{}}, {{}}, []
_loft, _tube, _fin = loft, tube, fin
def loft(prof, m, part, nx=170, nr=72, **kw):
    PROFILES.append((part, [tuple(float(c) for c in r) for r in prof], kw.get('pw', .9), kw.get('yoff', 0.0), m.name))
    return _loft(prof, m, part, nx=max(12, int(nx * {0.36 * LODK})), nr=max(12, int(nr * {0.46 * LODK})), **kw)
def tube(pts, r0, r1, m, part, n=48, sides=10, **kw):
    return _tube(pts, r0, r1, m, part, n=max(4, int(n * {0.36 * LODK})), sides=max(4, int(sides * {0.56 * LODK})), **kw)
def fin(base, tips, m, part, y=0.0, na=120, nr=26, yt=None, **kw):
    _fin(base, tips, m, part, y=y, na=max(16, int(na * {0.42 * LODK})), nr=max(5, int(nr * {0.34 * LODK})), yt=yt, **kw)
    if y < -.02:  # fins that the side view only needed once: give the other flank one too
        _fin(base, tips, m, part, y=-y, na=max(16, int(na * {0.42 * LODK})), nr=max(5, int(nr * {0.34 * LODK})), yt=None if yt is None else -yt, **kw)
# ------------------------------------------------------------------ the creatures''')
exec(compile(src, 'creatures', 'exec'), globals())
# lights and world exactly as for the sprites
full = open(os.path.join(HERE, 'creatures.py')).read()
light = full.split("S.camera = co", 1)[1].split("S.render.engine = 'CYCLES'", 1)[0]
exec(light, globals())
t0 = time.time()
objs = [(p, o) for p, c in parts.items() for o in c.objects]
PARTS = list(parts)
# ---- an own UV rectangle for every object, sized by its surface
info = []
for p, o in objs:
    me = o.data; f0 = list(me.polygons[0].vertices)
    if f0[3] - f0[0] == 1: nk, wrap = f0[1] - f0[0], False
    else: nk, wrap = f0[3] - f0[0], True
    nv = len(me.vertices); rows = nv // nk
    co = np.array([v.co[:] for v in me.vertices]).reshape(rows, nk, 3)
    ring = co if not wrap else np.concatenate([co, co[:, :1]], axis=1)
    lw = np.linalg.norm(np.diff(ring, axis=1), axis=2).sum(1).max()
    lh = np.linalg.norm(np.diff(co, axis=0), axis=2).sum(0).max()
    info.append((nk, wrap, rows, max(lw, 1e-4), max(lh, 1e-4)))
# ---- the builders wind their faces inwards: baking and lighting need them to point out
import bmesh
for i, (p, o) in enumerate(objs):
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
    if info[i][1]:                      # closed bodies and tubes
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    else:                               # thin fins: face the flank they sit on
        bm.normal_update()
        side = sum(v.co.y for v in bm.verts) / len(bm.verts)
        want = 1.0 if side > .02 else -1.0
        if sum(f.normal.y * f.calc_area() for f in bm.faces) * want < 0: bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
    bm.to_mesh(o.data); bm.free(); o.data.update()
def pack(k):
    order = sorted(range(len(objs)), key=lambda i: -max(6, info[i][4] * k))
    x = y = 2; rowh = 0; R = [None] * len(objs)
    for i in order:
        w = int(min(TS - 8, max(6, info[i][3] * k))); h = int(min(TS - 8, max(6, info[i][4] * k)))
        if x + w + 5 > TS: x = 2; y += rowh + 5; rowh = 0
        if y + h + 3 > TS: return None
        R[i] = (x, y, w, h); x += w + 5; rowh = max(rowh, h)
    return R
lo, hi = 10.0, 6000.0
for _ in range(30):
    mid = (lo + hi) / 2
    if pack(mid): lo = mid
    else: hi = mid
RECT = pack(lo)
print('texels per unit', round(lo), 'objects', len(objs))
for i, (p, o) in enumerate(objs):
    me = o.data; nk, wrap, rows = info[i][:3]; x, y, w, h = RECT[i]
    uvl = me.uv_layers.new(name='bake')
    for poly in me.polygons:
        vids = [me.loops[li].vertex_index for li in poly.loop_indices]
        cols = [v % nk for v in vids]
        seam = wrap and 0 in cols and nk - 1 in cols
        for li, v in zip(poly.loop_indices, vids):
            c = v % nk; r = v // nk
            if seam and c == 0 and len(vids) <= 4: c = nk
            u = c / (nk if wrap else nk - 1); vv = r / max(rows - 1, 1)
            uvl.data[li].uv = ((x + .5 + u * (w - 1)) / TS, (y + .5 + vv * (h - 1)) / TS)
    a = me.attributes.new('part', 'INT', 'POINT')
    a.data.foreach_set('value', [PARTS.index(p)] * len(me.vertices))
for m in bpy.data.materials:
    for n in m.node_tree.nodes:
        if n.type == 'UVMAP': n.uv_map = 'UVMap'
for p, o in objs:
    o.hide_render = False
bpy.ops.object.select_all(action='DESELECT')
for p, o in objs: o.select_set(True)
bpy.context.view_layer.objects.active = objs[0][1]
bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active; me = ob.data
me.uv_layers.active = me.uv_layers['bake']
S.render.engine = 'CYCLES'; S.cycles.samples = SPP; S.cycles.max_bounces = 5; S.cycles.transparent_max_bounces = 16
S.cycles.diffuse_bounces = 2; S.cycles.glossy_bounces = 3
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - High Contrast'; S.view_settings.exposure = -0.05
S.render.bake.margin = 5; S.render.bake.use_clear = True
def target(img):
    for m in me.materials:
        nt = m.node_tree
        n = nt.nodes.get('bk') or nt.nodes.new('ShaderNodeTexImage'); n.name = 'bk'; n.image = img
        nt.nodes.active = n; n.select = True
def output(m): return next(n for n in m.node_tree.nodes if n.type == 'OUTPUT_MATERIAL')
final = {m.name: output(m).inputs['Surface'].links[0].from_socket for m in me.materials}
def bake(kind, name, samples):
    img = bpy.data.images.new(name, TS, TS, alpha=True, float_buffer=True); target(img)
    S.cycles.samples = samples
    bpy.ops.object.bake(type=kind)
    return img
def save(img, path, scene_view=True):
    S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGB'; S.render.image_settings.color_depth = '8'
    img.save_render(path, scene=S)
# colour: fins opaque while baking, their transparency comes separately
for m in me.materials:
    if m.name in OPAQUE: m.node_tree.links.new(OPAQUE[m.name], output(m).inputs['Surface'])
save(bake('COMBINED', 'col', SPP), f'{OUT}/{NAME}_col.png')
print('colour baked', round(time.time() - t0))
def emit_with(socket_of):
    for m in me.materials:
        nt = m.node_tree; em = nt.nodes.get('em') or nt.nodes.new('ShaderNodeEmission'); em.name = 'em'
        for l in list(em.inputs['Color'].links): nt.links.remove(l)
        s = socket_of(m)
        if isinstance(s, tuple): em.inputs['Color'].default_value = s
        else: nt.links.new(s, em.inputs['Color'])
        nt.links.new(em.outputs[0], output(m).inputs['Surface'])
emit_with(lambda m: GLOW.get(m.name, (0, 0, 0, 1)))
S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'; S.view_settings.exposure = -0.4
save(bake('EMIT', 'glow', 4), f'{OUT}/{NAME}_glow.png')
emit_with(lambda m: ALPHA.get(m.name, (1, 1, 1, 1)))
S.view_settings.view_transform = 'Raw'; S.view_settings.exposure = 0
save(bake('EMIT', 'alpha', 4), f'{OUT}/{NAME}_alpha.png')
print('glow and alpha baked', round(time.time() - t0))
# ---- mesh
me.calc_loop_triangles()
nv = len(me.vertices); co = np.empty(nv * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
M = np.array(ob.matrix_world, np.float32); co = co @ M[:3, :3].T + M[:3, 3]
nor = np.array([v.normal[:] for v in me.vertices], np.float32)
part = np.empty(nv, np.int32); me.attributes['part'].data.foreach_get('value', part)
uvd = np.empty(len(me.loops) * 2, np.float32); me.uv_layers['bake'].data.foreach_get('uv', uvd); uvd = uvd.reshape(-1, 2)
verts = {}; V = []; opaque = []; trans = []
trmat = [m.name in ALPHA for m in me.materials]
for t in me.loop_triangles:
    tri = []
    for li, vi in zip(t.loops, t.vertices):
        key = (vi, int(uvd[li][0] * 65535 + .5), int(uvd[li][1] * 65535 + .5), trmat[t.material_index])
        j = verts.get(key)
        if j is None: j = verts[key] = len(V); V.append(key)
        tri.append(j)
    (trans if trmat[t.material_index] else opaque).extend(tri)
vi = np.array([k[0] for k in V])
pos = np.clip(np.round(co[vi] * 20000), -32767, 32767).astype(np.int16)
uv = np.array([(k[1], 65535 - k[2]) for k in V], np.uint16)
nn = np.zeros((len(V), 4), np.int8); nn[:, :3] = np.round(np.clip(nor[vi], -1, 1) * 127)
meta4 = np.zeros((len(V), 2), np.uint8); meta4[:, 0] = part[vi]; meta4[:, 1] = [k[3] for k in V]
idx = np.array(opaque + trans, np.uint32)
with open(f'{OUT}/{NAME}.bin', 'wb') as f:
    for a in (pos, uv, nn, meta4, idx): f.write(a.tobytes())
def table(prof, pw, yoff):
    xa, xb = prof[0][0], prof[-1][0]
    return [[round(x, 4)] + [round(float(c), 4) for c in cr(prof, x)] for x in [xa + (xb - xa) * i / 40 for i in range(41)]]
json.dump(dict(nv=len(V), ni=len(idx), opaque=len(opaque), parts=PARTS, hinge=meta.get('hinge'), maxopen=meta.get('maxopen', 0), frame=meta['frame'],
               lofts=[dict(part=p, pw=pw, yoff=yo, mat=m, t=table(prof, pw, yo)) for p, prof, pw, yo, m in PROFILES if max(r[3] for r in prof) > .015]),
          open(f'{OUT}/{NAME}.json', 'w'))
print('DONE', NAME, 'verts', len(V), 'tris', len(idx) // 3, 'seconds', round(time.time() - t0))
