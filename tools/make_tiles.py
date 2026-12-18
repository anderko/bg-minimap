#!/usr/bin/env python3
"""Cut an OpenStreetMap extract of Bulgaria into small detail tiles for Bulgaria 3D.

Usage:  python tools/make_tiles.py bulgaria-latest.osm.pbf tiles/
        python tools/make_tiles.py --json elements.json tiles/     (test input: Overpass-style elements)

Each tile covers 240 x 240 map units (2.4 km). Map units: x = (lon - 24.749) * 8257,
z = (42.142 - lat) * 11132. Coordinates inside a tile are stored as integers in tenths
of a unit (metres), relative to the tile's north-west corner.

Tile file (tiles/<i>_<j>.json), all point lists are flat [x0, z0, x1, z1, ...]:
  n, e  name of the main settlement in the tile (Bulgarian, English)
  b     buildings   [levels, building type ('' = yes), amenity/historic/tourism, points]
  r     roads       [highway type, points]
  w     waterways   [type, name, points]
  a     water areas [points]
  l     land use    [class, points]
  t     railways    [points]
  m     named places [x, z, category, name, English name, religion]
tiles/index.json lists the tiles that exist.
"""
import json, math, os, sys, time

TS = 240
MAIN = (-1900, 880, -480, 2660)          # the hand-built main map: never needs live tiles
LUK = {'residential': 'r', 'industrial': 'i', 'commercial': 'c', 'retail': 'c', 'cemetery': 'cm', 'grass': 'g',
       'meadow': 'g', 'forest': 'w', 'railway': 'i', 'construction': 'i', 'religious': 'c', 'vineyard': 'v',
       'orchard': 'o', 'farmland': 'f'}
AM = {'restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'theatre', 'library', 'place_of_worship', 'townhall',
      'university', 'school', 'cinema', 'marketplace', 'fountain', 'pharmacy', 'hospital', 'community_centre'}
TO = {'museum', 'hotel', 'guest_house', 'attraction', 'viewpoint', 'artwork', 'gallery'}
SKIP_HW = {'footway', 'path', 'steps', 'cycleway', 'service', 'track', 'corridor', 'elevator', 'platform',
           'proposed', 'construction'}
TILES = {}
STATS = {'ways': 0, 'nodes': 0}
# In Bulgaria's OpenStreetMap data provinces (oblasti) are admin_level 4 and municipalities (obshtini) level 5.
# Internally they are kept as 6 (province) and 8 (municipality).
ADMIN = {'4': 6, '5': 8}
BORDER_RELS = {}    # relation id -> [level, name, English name, [way ids]]
BORDER_WAYS = {}    # way id -> lowest admin level it belongs to
BORDER_GEOM = {}    # way id -> [(x, z), ...]


def px(lon): return (lon - 24.749) * 8257
def pz(lat): return (42.142 - lat) * 11132
def tkey(x, z): return (math.floor(x / TS), math.floor(z / TS))


def tile(k):
    t = TILES.get(k)
    if t is None:
        t = TILES[k] = {'b': [], 'r': [], 'w': [], 'a': [], 'l': [], 't': [], 'm': [], 'seen': set(), 'n': '', 'e': ''}
    return t


def flat(pts, k):
    ox, oz = k[0] * TS, k[1] * TS
    out = []
    for x, z in pts:
        out.append(int(round((x - ox) * 10)))
        out.append(int(round((z - oz) * 10)))
    return out


def J(v): return json.dumps(v, ensure_ascii=False, separators=(',', ':'))


def clip_seg(a, b, r):
    """Liang-Barsky: the part of segment a-b inside rect r = (x0, x1, z0, z1), or None."""
    x0, z0 = a
    dx, dz = b[0] - x0, b[1] - z0
    t0, t1 = 0.0, 1.0
    for p, q in ((-dx, x0 - r[0]), (dx, r[1] - x0), (-dz, z0 - r[2]), (dz, r[3] - z0)):
        if p == 0:
            if q < 0:
                return None
        else:
            t = q / p
            if p < 0:
                if t > t1: return None
                if t > t0: t0 = t
            else:
                if t < t0: return None
                if t < t1: t1 = t
    return (x0 + dx * t0, z0 + dz * t0), (x0 + dx * t1, z0 + dz * t1)


def split_line(pts):
    """Cut a polyline at tile borders. Returns {tile key: [run, run, ...]}."""
    runs = {}
    for a, b in zip(pts, pts[1:]):
        i0, i1 = sorted((math.floor(a[0] / TS), math.floor(b[0] / TS)))
        j0, j1 = sorted((math.floor(a[1] / TS), math.floor(b[1] / TS)))
        for i in range(i0, i1 + 1):
            for j in range(j0, j1 + 1):
                c = clip_seg(a, b, (i * TS, i * TS + TS, j * TS, j * TS + TS))
                if not c or (abs(c[0][0] - c[1][0]) < 1e-9 and abs(c[0][1] - c[1][1]) < 1e-9):
                    continue
                L = runs.setdefault((i, j), [])
                if L and abs(L[-1][-1][0] - c[0][0]) < 1e-6 and abs(L[-1][-1][1] - c[0][1]) < 1e-6:
                    L[-1].append(c[1])
                else:
                    L.append([c[0], c[1]])
    return runs


def clip_poly(pts, r):
    """Sutherland-Hodgman clip of a polygon to rect r = (x0, x1, z0, z1)."""
    def run(P, inside, cut):
        out = []
        for n in range(len(P)):
            a, b = P[n - 1], P[n]
            ia, ib = inside(a), inside(b)
            if ia and ib: out.append(b)
            elif ia and not ib: out.append(cut(a, b))
            elif ib: out.append(cut(a, b)); out.append(b)
        return out
    def cx(v): return lambda a, b: (v, a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]))
    def cz(v): return lambda a, b: (a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]), v)
    P = pts[:-1] if len(pts) > 1 and pts[0] == pts[-1] else pts[:]
    for inside, cut in ((lambda p: p[0] >= r[0], cx(r[0])), (lambda p: p[0] <= r[1], cx(r[1])),
                        (lambda p: p[1] >= r[2], cz(r[2])), (lambda p: p[1] <= r[3], cz(r[3]))):
        P = run(P, inside, cut)
        if len(P) < 3: return None
    return P


def in_main(x, z): return MAIN[0] < x < MAIN[1] and MAIN[2] < z < MAIN[3]


def add_named(x, z, t):
    name = t.get('name')
    if not name: return
    c = t.get('historic') or (t.get('tourism') if t.get('tourism') in TO else None) \
        or (t.get('amenity') if t.get('amenity') in AM else None) or ('park' if t.get('leisure') == 'park' else None) \
        or ('town' if t.get('place') in ('town', 'village', 'city') else None)
    if not c: return
    k = tkey(x, z)
    T = tile(k)
    if name in T['seen']: return
    T['seen'].add(name)
    T['m'].append(J(flat([(x, z)], k) + [c, name, t.get('name:en', ''), t.get('religion', '')]))
    if c == 'town' and not T['n']:
        T['n'], T['e'] = name, t.get('name:en', '')


DISTRICTS = []  # city districts and neighbourhoods: [x, z, 'q', name, English name, population]


# Extra points of interest for the whole country, written to extras.json:
# [x, z, category, name, English name, kind, start date, 1 if abandoned / disused / ruined]
# categories: bu = bunker, mi = military site, mn = mine (kind is 'type:resource'), ab = abandoned village or building
EXTRAS = []
LIFE = ('abandoned:', 'disused:', 'ruins:')
MIL = ('barracks', 'airfield', 'base', 'naval_base', 'range', 'training_area', 'danger_area', 'checkpoint')
PLACES = ('village', 'hamlet', 'isolated_dwelling', 'town')
ORES = ('gold', 'silver', 'copper', 'lead', 'zinc', 'iron', 'iron_ore', 'uranium', 'manganese', 'chromium', 'coal', 'lignite')


def lifecycle(t, key):
    """Value of a tag whether it is current or carries a lifecycle prefix: (value, is_old)."""
    if t.get(key): return t[key], False
    for pre in LIFE:
        if t.get(pre + key): return t[pre + key], True
    return None, False


def extra(t):
    """(category, kind, old) for an object that belongs to extras.json, else None."""
    gone = t.get('abandoned') == 'yes' or t.get('ruins') == 'yes' or t.get('disused') == 'yes'
    mil, old = lifecycle(t, 'military')
    if mil == 'bunker' or t.get('historic') == 'bunker':
        if t.get('bunker_type') in ('munitions', 'hardened_aircraft_shelter', 'storage'): return None
        return 'bu', t.get('bunker_type', ''), old or gone
    land, lold = lifecycle(t, 'landuse')
    if mil in MIL or land == 'military':
        return 'mi', mil or 'area', old or lold or gone
    mm, mold = lifecycle(t, 'man_made')
    res = (t.get('resource') or '').split(';')[0].strip().lower()
    if mm in ('adit', 'mineshaft') or t.get('historic') in ('mine', 'mine_shaft', 'adit') or t.get('industrial') == 'mine':
        return 'mn', (mm or 'mine') + ':' + res, mold or gone or 'historic' in t
    if land == 'quarry' and (res in ORES or (res and t.get('name'))):
        return 'mn', 'quarry:' + res, lold or gone
    place, pold = lifecycle(t, 'place')
    if place in PLACES and (pold or gone or t.get('population') == '0'):
        return 'ab', place, True
    b, bold = lifecycle(t, 'building')
    if b and (bold or gone or b == 'ruins') and (t.get('name') or b not in ('yes', 'ruins', 'roof', 'shed', 'hut', 'garage')):
        return 'ab', 'building', True
    return None


def add_extra(t, x, z):
    e = extra(t)
    if not e: return
    EXTRAS.append([round(x), round(z), e[0], t.get('name:bg') or t.get('name', ''), t.get('name:en') or t.get('int_name') or '',
                   e[1], (t.get('start_date') or '')[:20], 1 if e[2] else 0])


def add_node(t, lon, lat):
    STATS['nodes'] += 1
    x, z = px(lon), pz(lat)
    add_extra(t, x, z)
    if not t.get('name'): return
    if t.get('place') in ('suburb', 'quarter', 'neighbourhood') and t.get('name'):
        try: pop = int(float(t.get('population', 0) or 0))
        except ValueError: pop = 0
        DISTRICTS.append([round(x), round(z), 'q', t.get('name:bg') or t['name'], t.get('name:en') or t.get('int_name') or '', pop])
    if not in_main(x, z): add_named(x, z, t)


def add_way(t, lonlat):
    if len(lonlat) < 2: return
    STATS['ways'] += 1
    p = [(px(lo), pz(la)) for lo, la in lonlat]
    add_extra(t, sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p))
    if all(in_main(x, z) for x, z in p): return
    if t.get('name'):
        add_named(sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p), t)
    if t.get('building'):
        if len(p) < 3 or len(p) > 400: return
        k = tkey(*p[0])
        try: lv = int(float(t.get('building:levels', 0) or 0))
        except ValueError: lv = 0
        b = t['building']
        tile(k)['b'].append(J([lv, '' if b == 'yes' else b, t.get('amenity') or t.get('historic') or t.get('tourism') or '', flat(p, k)]))
    elif t.get('highway'):
        if t['highway'] in SKIP_HW: return
        for k, runs in split_line(p).items():
            for r in runs: tile(k)['r'].append(J([t['highway'], flat(r, k)]))
    elif t.get('waterway'):
        for k, runs in split_line(p).items():
            for r in runs: tile(k)['w'].append(J([t['waterway'], t.get('name', ''), flat(r, k)]))
    elif t.get('railway') == 'rail':
        for k, runs in split_line(p).items():
            for r in runs: tile(k)['t'].append(J(flat(r, k)))
    elif len(p) > 2:
        cls = None
        if t.get('natural') == 'water': cls = 'WATER'
        elif t.get('landuse') in LUK: cls = LUK[t['landuse']]
        elif t.get('leisure') in ('park', 'garden'): cls = 'p'
        elif t.get('leisure') in ('pitch', 'stadium'): cls = 's'
        elif t.get('natural') == 'wood': cls = 'w'
        elif t.get('natural') == 'beach': cls = 'r'
        if not cls: return
        xs, zs = [q[0] for q in p], [q[1] for q in p]
        i0, i1, j0, j1 = math.floor(min(xs) / TS), math.floor(max(xs) / TS), math.floor(min(zs) / TS), math.floor(max(zs) / TS)
        if (i1 - i0 + 1) * (j1 - j0 + 1) > 900: return
        for i in range(i0, i1 + 1):
            for j in range(j0, j1 + 1):
                c = clip_poly(p, (i * TS, i * TS + TS, j * TS, j * TS + TS))
                if not c: continue
                f = flat(c, (i, j))
                tile((i, j))['a' if cls == 'WATER' else 'l'].append(J(f) if cls == 'WATER' else J([cls, f]))


def add_border_rel(rid, level, name, name_en, way_ids):
    BORDER_RELS[rid] = [level, name, name_en, list(way_ids)]
    for w in way_ids:
        BORDER_WAYS[w] = min(level, BORDER_WAYS.get(w, 99))


def add_border_way(wid, lonlat):
    if len(lonlat) > 1:
        BORDER_GEOM[wid] = [(px(lo), pz(la)) for lo, la in lonlat]


def simplify(pts, tol):
    """Douglas-Peucker, iterative."""
    if len(pts) < 3: return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, az = pts[a]; bx, bz = pts[b]
        dx, dz = bx - ax, bz - az
        L = math.hypot(dx, dz) or 1e-9
        best, bi = 0.0, -1
        for i in range(a + 1, b):
            d = abs((pts[i][0] - ax) * dz - (pts[i][1] - az) * dx) / L
            if d > best: best, bi = d, i
        if best > tol:
            keep[bi] = True
            stack.append((a, bi)); stack.append((bi, b))
    return [p for p, k in zip(pts, keep) if k]


def write_extras(out):
    """Bunkers, military sites and abandoned places; two of a kind closer than 30 m count once."""
    seen, rows, n = set(), [], {}
    for b in EXTRAS:
        k = (b[2], round(b[0] / 3), round(b[1] / 3))
        if k in seen: continue
        seen.add(k); rows.append(b); n[b[2]] = n.get(b[2], 0) + 1
    with open(os.path.join(out, 'extras.json'), 'w', encoding='utf-8') as fh:
        json.dump(rows, fh, ensure_ascii=False, separators=(',', ':'))
    print('extras:', n)


def write_districts(out):
    """City districts (place = suburb, quarter, neighbourhood), in the format of bg-villages.json."""
    with open(os.path.join(out, 'districts.json'), 'w', encoding='utf-8') as fh:
        json.dump(DISTRICTS, fh, ensure_ascii=False, separators=(',', ':'))
    print('districts: %d' % len(DISTRICTS))


def write_borders(out):
    """Province (level 6) and municipality (level 8) borders with label points."""
    os.makedirs(out, exist_ok=True)
    good, labels = set(), {6: [], 8: []}
    for rid, (lv, name, en, ways) in BORDER_RELS.items():
        have = [w for w in ways if w in BORDER_GEOM]
        if not ways or len(have) < 0.9 * len(ways) or not name: continue      # clipped foreign units are incomplete
        xs = [p[0] for w in have for p in BORDER_GEOM[w]]
        zs = [p[1] for w in have for p in BORDER_GEOM[w]]
        labels[lv].append([int(round((min(xs) + max(xs)) / 2)), int(round((min(zs) + max(zs)) / 2)), name, en])
        good.update(have)
    lines = {6: [], 8: []}
    for w in good:
        lv = BORDER_WAYS[w]
        p = simplify(BORDER_GEOM[w], 12.0)
        lines[6 if lv <= 6 else 8].append([int(round(v)) for q in p for v in q])
    with open(os.path.join(out, 'borders.json'), 'w', encoding='utf-8') as fh:
        fh.write(J({'v': 1, 'p': labels[6], 'm': labels[8], 'l6': lines[6], 'l8': lines[8]}))
    print('borders: %d provinces, %d municipalities, %d + %d lines' % (len(labels[6]), len(labels[8]), len(lines[6]), len(lines[8])))


def write(out):
    os.makedirs(out, exist_ok=True)
    keys, size = [], 0
    for (i, j), T in TILES.items():
        if len(T['b']) + len(T['r']) < 3: continue
        if MAIN[0] < i * TS and i * TS + TS < MAIN[1] and MAIN[2] < j * TS and j * TS + TS < MAIN[3]: continue
        body = '{"v":2,"n":%s,"e":%s,%s}' % (J(T['n']), J(T['e']), ','.join('"%s":[%s]' % (f, ','.join(T[f])) for f in 'brwaltm'))
        with open(os.path.join(out, '%d_%d.json' % (i, j)), 'w', encoding='utf-8') as fh: fh.write(body)
        size += len(body.encode('utf-8'))
        keys.append('%d_%d' % (i, j))
    with open(os.path.join(out, 'index.json'), 'w', encoding='utf-8') as fh:
        fh.write(J({'v': 2, 'ts': TS, 'made': time.strftime('%Y-%m-%d'), 'count': len(keys), 'keys': ' '.join(keys)}))
    print('tiles: %d, total %.1f MB, ways %d, tagged nodes %d' % (len(keys), size / 1e6, STATS['ways'], STATS['nodes']))


def from_json(path):
    els = json.load(open(path, encoding='utf-8'))
    for e in els:
        t = e.get('tags') or {}
        if e['type'] == 'relation' and t.get('boundary') == 'administrative' and t.get('admin_level') in ADMIN:
            add_border_rel(e['id'], ADMIN[t['admin_level']], t.get('name', ''), t.get('name:en', ''), [m['ref'] for m in e.get('members', []) if m['type'] == 'way'])
    for e in els:
        t = e.get('tags') or {}
        if e['type'] == 'node': add_node(t, e['lon'], e['lat'])
        elif e['type'] == 'way':
            ll = [(g['lon'], g['lat']) for g in e.get('geometry', []) if g]
            if e.get('id') in BORDER_WAYS: add_border_way(e['id'], ll)
            add_way(t, ll)


def from_pbf(path):
    import osmium

    class Relations(osmium.SimpleHandler):
        def relation(self, r):
            if r.tags.get('boundary') != 'administrative': return
            lv = r.tags.get('admin_level')
            if lv not in ADMIN: return
            add_border_rel(r.id, ADMIN[lv], r.tags.get('name', ''), r.tags.get('name:en', ''), [m.ref for m in r.members if m.type == 'w'])

    Relations().apply_file(path)
    print('border relations: %d, ways: %d' % (len(BORDER_RELS), len(BORDER_WAYS)))

    class Handler(osmium.SimpleHandler):
        def node(self, n):
            if len(n.tags) == 0: return
            t = {tag.k: tag.v for tag in n.tags}
            if 'name' in t or extra(t):
                try: add_node(t, n.location.lon, n.location.lat)
                except Exception: pass

        def way(self, w):
            if w.id in BORDER_WAYS:
                bp = []
                for nd in w.nodes:
                    try: bp.append((nd.lon, nd.lat))
                    except Exception: pass
                add_border_way(w.id, bp)
            if len(w.tags) == 0: return
            t = {tag.k: tag.v for tag in w.tags}
            if not ('building' in t or 'highway' in t or 'waterway' in t or 'railway' in t or 'landuse' in t
                    or 'leisure' in t or 'natural' in t or extra(t)): return
            pts = []
            for nd in w.nodes:
                try: pts.append((nd.lon, nd.lat))
                except Exception: pass
            add_way(t, pts)

    Handler().apply_file(path, locations=True, idx='flex_mem')


if __name__ == '__main__':
    a = sys.argv[1:]
    t0 = time.time()
    if a and a[0] == '--json': from_json(a[1]); write(a[2]); write_borders(a[2]); write_districts(a[2]); write_extras(a[2])
    elif len(a) == 2: from_pbf(a[0]); write(a[1]); write_borders(a[1]); write_districts(a[1]); write_extras(a[1])
    else: sys.exit(__doc__)
    print('done in %.0f s' % (time.time() - t0))
