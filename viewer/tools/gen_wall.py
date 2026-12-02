"""Навесная тумба 600×700×200 с двумя распашными дверцами и двумя полками → .b3d.

Запуск из папки viewer:  python3 tools/gen_wall.py out.b3d [thumb.png]
Шаблон (версия, камера, навески 807, евровинты) берётся из samples/тумбаВан.b3d.
"""
import sys, os, struct, math, random, time, copy
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bz
from bz import N, node, i, f, s, b, flag

W, H, D = 600.0, 700.0, 200.0
T = 16.0            # carcass/door board
TB = 3.0            # back HDF
DOOR_Z = D - T      # 184: front plane of carcass
C0 = TB             # carcass starts behind... back occupies Z 0..3
CD = DOOR_Z - C0    # 181 carcass panel depth
MAT = 'ДСП EGGER Белый Премиум W1000 ST9W1000_ST9_16'
MAT_BACK = 'ХДФ белый 3 мм'
EDGE_THIN = dict(mat='Кромка 0,8х19 в тон', sign='0,8х19 в тон', thick=1.0, width=19.0)
EDGE_DOOR = dict(mat='Кромка 2х19 в тон', sign='2х19 в тон', thick=2.0, width=19.0)

src = bz.read(os.path.join(HERE, '..', 'samples', 'тумбаВан.b3d'))
sdoc = src['doc']
rng = random.Random(20261201)
ids = iter(range(105, 100000))

# ---------- helpers ----------
def trans(x, y, z, q=(0, 0, 0, 1)):
    return node('Trans', f('X', x), f('Y', y), f('Z', z), f('Rx', q[0]), f('Ry', q[1]), f('Rz', q[2]), f('Rw', q[3]))

S2 = math.sqrt(0.5)
Q_SIDE = (0.0, -S2, 0.0, S2)     # local x -> +Z, y -> +Y, thickness z -> -X
Q_HORIZ = (-S2, 0.0, 0.0, S2)    # local x -> +X, y -> -Z, thickness z -> +Y
Q_FRONT = (0.0, 0.0, 0.0, 1.0)   # local x -> +X, y -> +Y, thickness -> +Z

def rect_contour(w, h):
    # segments: 0 bottom (y=0), 1 right (x=w), 2 top (y=h), 3 left (x=0)
    pts = [(0, 0), (w, 0), (w, h), (0, h)]
    out = struct.pack('<I', 4)
    for k in range(4):
        a, c = pts[k], pts[(k + 1) % 4]
        out += b'\x10' + struct.pack('<4d', a[0], a[1], c[0], c[1])
    return out

def butt(elem, e):
    return node('Butt', s('Mat', e['mat']), f('Thick', e['thick']), f('Width', e['width']), i('Elem', elem),
                s('Sign', e['sign']), f('Overhung', 20.0), f('Allowance', 0.5), flag('Clip', False))

def panel(name, x, y, z, q, w, h, thick=T, mat=MAT, tex=None, edges=()):
    kids = [i('Type', 4002), s('Name', name), i('ID', next(ids)), trans(x, y, z, q), node('Params'),
            s('Mat', mat), f('Thick', thick)]
    if tex == 'h': kids += [i('TexDir', 1), f('TexAngle', 1.5707963705062866)]
    else: kids += [i('TexDir', 2)]
    kids.append(b('Contour', rect_contour(w, h)))
    if edges: kids.append(node('Butts', *[butt(el, e) for el, e in edges]))
    return node('Obj', *kids)

# ---------- simple mesh builder ----------
class Mesh:
    def __init__(s): s.tris = []; s.ctr = (0, 0, 0)
    def tri(s, a, b_, c):  # orient outward from the current primitive's centre (primitives are convex)
        n_ = cross(sub(b_, a), sub(c, a)); m = tuple((a[k] + b_[k] + c[k]) / 3 for k in range(3))
        if sum(x * y for x, y in zip(n_, sub(m, s.ctr))) < 0: a, c = c, a
        s.tris.append((a, b_, c))
    def quad(s, a, b_, c, d):
        s.tri(a, b_, c); s.tri(a, c, d)
    def box(s, x0, x1, y0, y1, z0, z1):
        s.ctr = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
        p = lambda X, Y, Z: (X, Y, Z)
        s.quad(p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1))
        s.quad(p(x1, y0, z0), p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0))
        s.quad(p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0))
        s.quad(p(x1, y0, z1), p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1))
        s.quad(p(x0, y1, z1), p(x1, y1, z1), p(x1, y1, z0), p(x0, y1, z0))
        s.quad(p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1))
    def cyl(s, c, axis, r, h0, h1, n=20):
        # axis: 'x','y','z'; c: centre on the other two axes
        def P(ang, h):
            u, v = r * math.cos(ang), r * math.sin(ang)
            if axis == 'x': return (h, c[0] + u, c[1] + v)
            if axis == 'y': return (c[0] + v, h, c[1] + u)
            return (c[0] + u, c[1] + v, h)
        def C(h):
            if axis == 'x': return (h, c[0], c[1])
            if axis == 'y': return (c[0], h, c[1])
            return (c[0], c[1], h)
        s.ctr = C((h0 + h1) / 2)
        for k in range(n):
            a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
            s.quad(P(a0, h0), P(a1, h0), P(a1, h1), P(a0, h1))
            s.tri(C(h1), P(a0, h1), P(a1, h1))
            s.tri(C(h0), P(a1, h0), P(a0, h0))
    def fix_winding(s):
        # orient every triangle outward from the centroid of its connected part (good enough for convex parts)
        pass

def norm(v):
    l = math.sqrt(sum(c * c for c in v)) or 1.0
    return tuple(c / l for c in v)
def sub(a, b_): return tuple(x - y for x, y in zip(a, b_))
def cross(a, b_): return (a[1] * b_[2] - a[2] * b_[1], a[2] * b_[0] - a[0] * b_[2], a[0] * b_[1] - a[1] * b_[0])

def tri_blob(parts):
    """parts: list of (material name, Mesh). Returns TriData bytes, edge list, bbox."""
    ident = struct.pack('<16d', 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)
    out = struct.pack('<I', len(parts))
    allpts = []; edge_lines = []
    for name, m in parts:
        nm = name.encode('utf-16le')
        out += struct.pack('<I', len(name)) + nm + ident + b'\x00' + struct.pack('<I', len(m.tris))
        # feature edges: edge -> list of face normals
        key = lambda p: tuple(round(c, 4) for c in p)
        emap = {}
        fn = []
        for t in m.tris:
            n_ = norm(cross(sub(t[1], t[0]), sub(t[2], t[0]))); fn.append(n_)
            for k in range(3):
                e = tuple(sorted((key(t[k]), key(t[(k + 1) % 3]))))
                emap.setdefault(e, []).append(n_)
        def visible(e):
            ns = emap[e]
            if len(ns) < 2: return True
            d = sum(x * y for x, y in zip(ns[0], ns[1]))
            return d < math.cos(math.radians(25))
        for t, n_ in zip(m.tris, fn):
            flags = 0
            for k in range(3):
                e = tuple(sorted((key(t[k]), key(t[(k + 1) % 3]))))
                if visible(e): flags |= 1 << k
            out += struct.pack('<9f', *t[0], *t[1], *t[2]) + struct.pack('<9f', *n_, *n_, *n_) + struct.pack('<3f', *n_) + struct.pack('<6f', 0, 0, 0, 0, 0, 0) + struct.pack('<I', flags)
            allpts += t
        for e, ns in emap.items():
            if visible(e): edge_lines.append(e)
    eb = struct.pack('<I', len(edge_lines))
    for a, c in edge_lines:
        eb += struct.pack('<II', 1, 2) + struct.pack('<6d', *a, *c)
    mn = [min(p[k] for p in allpts) for k in range(3)]; mx = [max(p[k] for p in allpts) for k in range(3)]
    return out, eb, len(edge_lines), mn, mx

furn = []   # FurnList entries
hw_objs = []

def new_fast_id():
    return rng.randrange(100_000_000, 2_100_000_000)

def hardware(name, pos, parts, holes, color=None):
    """parts/holes in local coords (world-aligned axes) relative to pos."""
    fid = new_fast_id()
    kids = [s('Name', name), i('FastID', fid), i('DatumMode', 1), f('ParamOffset', 0.0)]
    if color is not None: kids.append(i('Color', color))
    tri = eb = None
    if parts:
        tri, eb, ne, mn, mx = tri_blob(parts)
    else:
        pts = [h[0] for h in holes]; mn = [min(p[k] for p in pts) - 3 for k in range(3)]; mx = [max(p[k] for p in pts) + 3 for k in range(3)]
    for k, ax in enumerate('XYZ'): kids.append(f('Min' + ax, mn[k]))
    for k, ax in enumerate('XYZ'): kids.append(f('Max' + ax, mx[k]))
    if holes:
        kids.append(node('Holes', *[node('Hole', f('X', p[0]), f('Y', p[1]), f('Z', p[2]), f('DirX', d[0]), f('DirY', d[1]), f('DirZ', d[2]),
                                          f('Radius', r), f('Depth', dep), i('DrillMode', dm)) for p, d, r, dep, dm in holes]))
    if tri:
        kids += [b('TriData', tri), b('Edges', eb), i('RotTriIndex', len(parts)), i('RotHoleIndex', len(holes)), i('RotEdgeIndex', ne)]
    else:
        kids += [i('RotHoleIndex', -1), i('RotEdgeIndex', -1)]
    furn.append(N('F%d' % fid, 0, kids))
    obj = [i('Type', 3001), s('Name', name), i('ID', next(ids))]
    if color is not None: obj.append(i('Color', color))
    obj += [trans(*pos), node('Params'), i('FastID', fid), i('SalonType', 0)]
    return node('Obj', *obj)

def copy_furn(key, pos, q, name):
    e = copy.deepcopy(next(x for x in sdoc.get('FurnList').v if x.k == key))
    furn.append(e)
    return node('Obj', i('Type', 3001), s('Name', name), i('ID', next(ids)), trans(*pos, q), node('Params'),
                i('FastID', e.val('FastID')), i('SalonType', 0))

# ---------- carcass ----------
model = []
model.append(node('Obj', i('Type', 1001), s('Name', 'Габаритная рамка'), i('ID', next(ids)), i('Color', 65280),
                  f('Width', W), f('Height', H), f('Depth', D), f('GridSize', 0.0), f('LDistance', 200.0)))

model.append(panel('Бок левый', T, 0, C0, Q_SIDE, CD, H, edges=[(1, EDGE_THIN)]))
model.append(panel('Бок правый', W, 0, C0, Q_SIDE, CD, H, edges=[(1, EDGE_THIN)]))
IW = W - 2 * T  # 568
model.append(panel('Дно', T, 0, DOOR_Z, Q_HORIZ, IW, CD, tex='h', edges=[(0, EDGE_THIN)]))
model.append(panel('Крыша', T, H - T, DOOR_Z, Q_HORIZ, IW, CD, tex='h', edges=[(0, EDGE_THIN)]))
SH_W, SH_D = IW - 2, CD - 5      # 566 x 176, 1 mm clearance each side, 5 mm behind the doors
gap = (H - 2 * T - 2 * T) / 3    # 212 mm clear between shelves
shelf_y = [T + gap, T + gap + T + gap]
for k, y in enumerate(shelf_y, 1):
    model.append(panel(f'Полка {k}', T + 1, y, C0 + SH_D, Q_HORIZ, SH_W, SH_D, tex='h', edges=[(0, EDGE_THIN)]))
model.append(panel('Задняя стенка', 2, 2, 0, Q_FRONT, W - 4, H - 4, thick=TB, mat=MAT_BACK))

# ---------- connectors: euro screws 6.4x50 (copied catalogue item) ----------
ROT_Y180 = (0.0, 1.0, 0.0, 0.0)
for y in (T / 2, H - T / 2):
    for z in (C0 + 50, DOOR_Z - 50):
        for side in ('L', 'R'):
            key = 'F1476511571'
            e = copy.deepcopy(next(x for x in sdoc.get('FurnList').v if x.k == key))
            fid = new_fast_id(); e.k = 'F%d' % fid; e.get('FastID').v = fid
            furn.append(e)
            pos, q = ((0.0, y, z), (0, 0, 0, 1)) if side == 'L' else ((W, y, z), ROT_Y180)
            model.append(node('Obj', i('Type', 3001), s('Name', e.val('Name')), i('ID', next(ids)), i('Color', 0), trans(*pos, q),
                              i('FastID', fid), i('SalonType', 0)))

# ---------- wall hangers 807 (copied catalogue items) ----------
model.append(copy_furn('F974999488', (T, H - T, 16.0), (0.0, S2, 0.0, S2), 'Навеска мебельная 807 левая'))
model.append(copy_furn('F753130964', (W - T, H - T, 16.0), (0.0, -S2, 0.0, S2), 'Навеска мебельная 807 правая'))

# ---------- shelf supports ----------
def shelf_pin(side):
    sg = 1 if side == 'L' else -1
    m = Mesh()
    m.cyl((-4.0, 0.0), 'x', 2.5, -10.0 * sg, 0.0) if sg > 0 else m.cyl((-4.0, 0.0), 'x', 2.5, 0.0, 10.0)
    x0, x1 = (0.0, 12.0) if sg > 0 else (-12.0, 0.0)
    m.box(x0, x1, -7.0, 0.0, -5.0, 5.0)
    holes = [((0.0, -4.0, 0.0), (-sg, 0.0, 0.0), 2.5, 10.0, 2)]
    return [('Металл', m)], holes
for y in shelf_y:
    for z in (C0 + 35, C0 + SH_D - 35):
        for side, x in (('L', T), ('R', W - T)):
            parts, holes = shelf_pin(side)
            model.append(hardware('Полкодержатель штыревой 5 мм', (x, y, z), parts, holes))

# ---------- doors (blocks with hinge animation) ----------
DW, DH = W / 2 - 2, H - 4        # 298 x 696, gaps 1 mm outside, 2 mm between, 2 mm top/bottom
def hinge(side):
    """Overlay hinge 110°, cup Ø35. Local origin: cup centre on the inner door face (Z=184). sg=+1 for the left door."""
    sg = 1 if side == 'L' else -1
    cup = Mesh(); cup.cyl((0.0, 0.0), 'z', 17.5, 0.0, 11.5, 24)
    flange = Mesh(); flange.box(-24, 24, -4, 4, -1.5, 0.0)
    xs = -sg * (23.5 - T)            # side inner face relative to cup centre (left: -7.5)
    arm = Mesh(); xa = sorted((xs + sg * 4.0, xs + sg * 16.0)); arm.box(xa[0], xa[1], -7.5, 7.5, -44.0, -1.5)
    plate = Mesh(); xp = sorted((xs, xs + sg * 4.0)); plate.box(xp[0], xp[1], -20.0, 20.0, -48.0, -28.0)
    holes = [((0.0, 0.0, 0.0), (0.0, 0.0, 1.0), 17.5, 12.0, 2)]
    for dy in (-16.0, 16.0):
        holes.append(((xs, dy, -37.0), (-sg, 0.0, 0.0), 2.5, 12.0, 2))
    return [('Сталь', cup), ('Сталь', flange), ('Сталь', arm), ('Сталь', plate)], holes
def handle():
    m = Mesh()
    for dy in (-64.0, 64.0): m.cyl((0.0, dy), 'z', 5.0, 0.0, 26.0, 16)
    m.cyl((0.0, 30.0), 'y', 6.0, -80.0, 80.0, 18)
    holes = [((0.0, dy, 0.0), (0.0, 0.0, -1.0), 2.5, T, 1) for dy in (-64.0, 64.0)]
    return [('Металл', m)], holes

def door_block(side):
    left = side == 'L'
    x0 = 1.0 if left else W / 2 + 1
    hx = x0 + 22.5 if left else x0 + DW - 22.5
    objs = [panel('Дверь левая' if left else 'Дверь правая', x0, 2.0, DOOR_Z, Q_FRONT, DW, DH,
                  edges=[(k, EDGE_DOOR) for k in range(4)])]
    for y in (2.0 + 100, 2.0 + DH - 100):
        parts, holes = hinge(side)
        objs.append(hardware('Петля накладная 110° Ø35 с монтажной планкой', (hx, y, DOOR_Z), parts, holes))
    parts, holes = handle()
    hxh = x0 + DW - 40 if left else x0 + 40
    objs.append(hardware('Ручка-скоба 128 мм, металл', (hxh, 2.0 + 130, D), parts, holes))
    ax = 0.0 if left else W
    a, c = ((ax, H, D), (ax, 0.0, D)) if left else ((ax, 0.0, D), (ax, H, D))
    anim = node('Anim', i('AnimType', 1), node('AxisStart', f('x', a[0]), f('y', a[1]), f('z', a[2])),
                node('AxisEnd', f('x', c[0]), f('y', c[1]), f('z', c[2])))
    return node('Obj', i('Type', 1005), s('Name', 'Дверь распашная ' + ('левая' if left else 'правая')), i('ID', next(ids)),
                trans(0, 0, 0), node('Params'), anim, f('JointLength', 0.0), node('Objs', *objs))
model.append(door_block('L'))
model.append(door_block('R'))

# ---------- document ----------
def delphi_now():
    return time.time() / 86400.0 + 25569.0 + 3 / 24.0   # Moscow time, TDateTime

doc = node(None,
    sdoc.get('VersionMajor'), sdoc.get('VersionMinor'), sdoc.get('Estimate'),
    node('FurnList', *furn),
    node('Model', *model),
    node('ModelParams', s('Name', 'Model')),
    copy.deepcopy(sdoc.get('Camera')),
    node('Undo', i('ActiveIndex', 0), s('StartName', 'Новая модель'), node('Operations')),
    sdoc.get('HardwareKey'), sdoc.get('AppVersion'), N('DateTimeLastSaved', 9, delphi_now()))
doc.k = 'Document'

def header(thumb):
    return node('Header', i('Version', 15), b('Thumbnail', thumb),
                node('Article', s('Name', 'Тумба навесная 600×700×200'), i('ID', 5), f('LDistance', 0.0), f('LDistance.Min', 0.0),
                     f('LDistance.Max', 0.0), flag('Furniture', True), i('FileType', 1), node('ExtraInfo'), node('RotationList')))

if __name__ == '__main__':
    out = sys.argv[1]
    thumb = open(sys.argv[2], 'rb').read() if len(sys.argv) > 2 else src['header'].val('Thumbnail')
    bz.write(out, header(thumb), doc)
    print('written', out, 'furn', len(furn), 'objs', len(model))
