"""v2: compress Yeongju into a small empty world, keeping only landmark directions.
Positions: bearing from 영주시청 kept, distance squashed with sqrt so far villages come close.
Then overlapping landmarks are nudged apart."""
import json, math, sys, csv
from shapely.geometry import shape
from shapely.ops import unary_union

DL, DL2, OUT = sys.argv[1:4]
HALL = (128.62413, 36.80631)  # 영주시청 (행안부 민방위대피시설 데이터 좌표)
kx = 111320 * math.cos(math.radians(HALL[1])); ky = 110540
K = 420  # world px per sqrt(km)

def squash(lon, lat):
    e = (lon - HALL[0]) * kx / 1000; n = (lat - HALL[1]) * ky / 1000
    r = math.hypot(e, n)
    if r == 0: return [0.0, 0.0]
    s = K * math.sqrt(r) / r
    return [e * s, -n * s]  # screen y grows south

marks = []
for s in json.load(open(f'{DL2}/47210.json')):
    marks.append({'n': s['n'], 't': {'e': 'elem', 'm': 'mid', 'h': 'high'}[s['k']], 'll': [s['lng'], s['lat']]})
OFF = {  # name in source -> display name
    '영주시청 구내식당 지하1층': ('영주시청', 'hall'),
    '경상북도영주교육지원청 지하공공업무시설 1층': ('영주교육지원청', 'office'),
    '영주우체국 지하주차장 1~2층': ('영주우체국', 'office'),
    '풍기읍 주민자치센터 지하1층': ('풍기읍 주민자치센터', 'office'),
    '상망동 행정복지센터 지하주차장 1층': ('상망동 행정복지센터', 'office'),
}
for r in csv.DictReader(open(f'{DL2}/gb.csv', encoding='utf-8-sig')):
    if r['시설명'] in OFF:
        n, t = OFF[r['시설명']]
        marks.append({'n': n, 't': t, 'll': [float(r['경도(EPSG4326)']), float(r['위도(EPSG4326)'])]})
for m in marks:
    m['x'], m['y'] = squash(*m['ll'])
    m['ox'], m['oy'] = m['x'], m['y']
# nudge apart: minimum gap, hall stays fixed
GAP = 92
for it in range(400):
    moved = False
    for i, a in enumerate(marks):
        for b in marks[i + 1:]:
            dx, dy = b['x'] - a['x'], b['y'] - a['y']; d = math.hypot(dx, dy) or 0.01
            if d < GAP:
                p = (GAP - d) / 2; ux, uy = dx / d, dy / d
                if a['t'] != 'hall': a['x'] -= ux * p; a['y'] -= uy * p
                if b['t'] != 'hall': b['x'] += ux * p; b['y'] += uy * p
                moved = True
    if not moved: break
d = json.load(open(f'{DL}/yeongju.geojson'))
bd = unary_union([shape(f['geometry']) for f in d['features']]).simplify(0.004)
ring = [squash(x, y) for x, y in bd.exterior.coords]
# areas (읍면 names) for faint ground labels
areas = []
for f in d['features']:
    nm = f['properties']['adm_nm'].split()[-1]
    if nm.endswith('동'): continue
    p = shape(f['geometry']).representative_point()
    areas.append({'n': nm, 'x': round(squash(p.x, p.y)[0]), 'y': round(squash(p.x, p.y)[1])})
out = {'marks': [{'n': m['n'], 't': m['t'], 'x': round(m['x']), 'y': round(m['y'])} for m in marks],
       'ring': [[round(x), round(y)] for x, y in ring], 'areas': areas}
json.dump(out, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
xs = [p[0] for p in ring]; ys = [p[1] for p in ring]
print(len(marks), 'marks; world', round(min(xs)), round(max(xs)), round(min(ys)), round(max(ys)), 'iters', it)
