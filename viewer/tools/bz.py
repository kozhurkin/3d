"""Чтение и запись контейнера BZ85 Базис-Мебельщика (.b3d / .fr3d) с сохранением типов значений.

Запись побайтно совпадает с оригиналом (проверено на тумбаВан.b3d и Обувница.fr3d).
Дамп дерева:  python3 tools/bz.py file.b3d [--header]
"""
import struct, zlib

class N:
    __slots__ = ('k', 't', 'v')
    def __init__(s, k, t, v): s.k, s.t, s.v = k, t, v
    def __repr__(s): return f'N({s.k!r},{s.t},{s.v if s.t!=0 else len(s.v)})'
    def get(s, k):
        for c in s.v:
            if c.k == k: return c
    def val(s, k, d=None):
        c = s.get(k); return c.v if c else d
    def all(s, k): return [c for c in s.v if c.k == k]

# ---------- read ----------
class R:
    def __init__(s, d, p=0): s.d, s.p = d, p
    def u32(s): v = struct.unpack_from('<I', s.d, s.p)[0]; s.p += 4; return v
    def keys(s):
        n = s.u32(); k = []
        for _ in range(n):
            l = s.u32(); k.append(s.d[s.p:s.p+l].decode('cp1251')); s.p += l
        return k
    def node(s, K):
        key = s.u32(); cnt = s.u32(); t = s.d[s.p]; s.p += 1
        k = None if key == 0xffffffff else K[key]
        d = s.d
        if t == 0: return N(k, 0, [s.node(K) for _ in range(cnt)])
        if t in (1, 2): return N(k, t, t == 1)
        if t == 3: v = d[s.p]; s.p += 1
        elif t == 4: v = struct.unpack_from('<i', d, s.p)[0]; s.p += 4
        elif t in (5, 9): v = struct.unpack_from('<d', d, s.p)[0]; s.p += 8
        elif t == 6:
            l = s.u32(); raw = d[s.p:s.p+2*l]; s.p += 2*l
            try: v = raw.decode('utf-16le')
            except UnicodeDecodeError: v = raw
        elif t == 7: l = s.u32(); v = d[s.p:s.p+l]; s.p += l
        else: raise ValueError(f'type {t} at {s.p}')
        return N(k, t, v)

def read(path):
    d = open(path, 'rb').read()
    assert d[:4] == b'BZ85'
    r = R(d, 9); hk = r.keys(); header = r.node(hk)
    flags = d[r.p:r.p+5]; body = d[r.p+5:]
    if flags[4] == 1: body = zlib.decompress(body)
    b = R(body); dk = b.keys(); doc = b.node(dk)
    assert b.p == len(body)
    return dict(pre=d[4:9], header=header, flags=flags, doc=doc, hkeys=hk, dkeys=dk, body=body)

# ---------- write ----------
def collect_keys(n, acc):
    if n.k is not None: acc.add(n.k)
    if n.t == 0:
        for c in n.v: collect_keys(c, acc)
    return acc

def sort_keys(keys):
    return sorted(keys, key=lambda k: (len(k.encode('cp1251')), k.encode('cp1251')))

def enc_keys(keys):
    out = [struct.pack('<I', len(keys))]
    for k in keys:
        b = k.encode('cp1251'); out.append(struct.pack('<I', len(b)) + b)
    return b''.join(out)

def enc_node(n, idx, out):
    key = 0xffffffff if n.k is None else idx[n.k]
    t, v = n.t, n.v
    if t == 0:
        out.append(struct.pack('<IIB', key, len(v), 0))
        for c in v: enc_node(c, idx, out)
        return
    out.append(struct.pack('<IIB', key, 0, t))
    if t in (1, 2): pass
    elif t == 3: out.append(bytes([v]))
    elif t == 4: out.append(struct.pack('<i', v))
    elif t in (5, 9): out.append(struct.pack('<d', v))
    elif t == 6:
        raw = v if isinstance(v, (bytes, bytearray)) else v.encode('utf-16le')
        out.append(struct.pack('<I', len(raw)//2) + raw)
    elif t == 7: out.append(struct.pack('<I', len(v)) + bytes(v))
    else: raise ValueError(t)

def enc_tree(root, keys=None):
    keys = keys or sort_keys(collect_keys(root, set()) | {''})
    idx = {k: i for i, k in enumerate(keys)}
    out = [enc_keys(keys)]; enc_node(root, idx, out)
    return b''.join(out)

def write(path, header, doc, pre=b'\x01\x00\x00\xff\x00', flags=b'\x01\x00\x00\xff\x01', hkeys=None, dkeys=None, level=6):
    body = enc_tree(doc, dkeys)
    data = b'BZ85' + pre + enc_tree(header, hkeys) + flags + zlib.compress(body, level)
    open(path, 'wb').write(data)
    return body

# ---------- builders ----------
def node(k, *children): return N(k, 0, list(children))
def i(k, v): return N(k, 3 if 0 <= v <= 255 else 4, int(v))
def f(k, v): return N(k, 5, float(v))
def s(k, v): return N(k, 6, v)
def b(k, v): return N(k, 7, bytes(v))
def flag(k, v=True): return N(k, 1 if v else 2, bool(v))


def dump(n, ind=0, out=None):
    import sys as _s
    out = out or _s.stdout
    if n.t == 0:
        print(' ' * ind + f'{n.k} [0] ({len(n.v)}):', file=out)
        for c in n.v: dump(c, ind + 2, out)
    else:
        v = n.v
        if isinstance(v, (bytes, bytearray)): v = f'<{len(v)} байт>'
        elif isinstance(v, str) and len(v) > 80: v = v[:80] + '…'
        print(' ' * ind + f'{n.k} [{n.t}] = {v}', file=out)

if __name__ == '__main__':
    import sys as _s
    F = read(_s.argv[1])
    dump(F['header'] if '--header' in _s.argv else F['doc'])
