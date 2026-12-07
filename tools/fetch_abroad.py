#!/usr/bin/env python3
"""Fetch towns and villages of the neighbouring countries that lie inside the map's rectangle.

Usage: python tools/fetch_abroad.py tiles/abroad.json
Output: [[x, z, type ('c' city, 't' town, 'v' village), name, English/Latin name, population], ...]
in the same map units as the rest of Bulgaria 3D. Data: OpenStreetMap via the Overpass API.
"""
import json, sys, time, urllib.parse, urllib.request

# A plain rectangle query is cheap for the servers; Bulgarian places are removed afterwards
# by comparing with bg-villages.json, which already lists every settlement of Bulgaria.
QUERY = '[out:json][timeout:90];node[place~"^(city|town|village)$"](41.2,22.25,44.3,28.8);out;'
SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter',
           'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter']


def latin(s): return bool(s) and all(ord(ch) < 0x250 for ch in s)


def main(out, bg_file=None):
    data = None
    for attempt in range(5):
        url = SERVERS[attempt % len(SERVERS)]
        try:
            req = urllib.request.Request(url, data=('data=' + urllib.parse.quote(QUERY)).encode(),
                                         headers={'User-Agent': 'bulgaria-3d-map/1.0 (github.com/anderko/bg-minimap)'})
            with urllib.request.urlopen(req, timeout=120) as r:
                data = json.loads(r.read().decode('utf-8'))
            if data.get('elements'): break
        except Exception as e:
            print('retry', attempt, url, e)
            time.sleep(10)
    if not data or not data.get('elements'):
        print('no data'); return 1
    bg = set()
    if bg_file:
        for v in json.load(open(bg_file, encoding='utf-8')):
            bg.add((round(v[0] / 40), round(v[1] / 40)))
    rows = []
    for e in data['elements']:
        t = e.get('tags', {})
        name = t.get('name:bg') or t.get('name')
        if not name: continue
        en = t.get('name:en') or t.get('int_name') or (t.get('name') if latin(t.get('name', '')) else '') or ''
        try: pop = int(float(t.get('population', 0) or 0))
        except ValueError: pop = 0
        x, z = round((e['lon'] - 24.749) * 8257), round((42.142 - e['lat']) * 11132)
        gx, gz = round(x / 40), round(z / 40)
        if any((gx + a, gz + b) in bg for a in (-1, 0, 1) for b in (-1, 0, 1)): continue
        rows.append([x, z, t.get('place', 'v')[0], name, en, pop])
    with open(out, 'w', encoding='utf-8') as fh:
        json.dump(rows, fh, ensure_ascii=False, separators=(',', ':'))
    print('places abroad:', len(rows))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None))
