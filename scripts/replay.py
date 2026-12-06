"""Build the K-root replay from the same capture and codebook as the explorer."""
import gzip
import json
from math import cos, radians, sin
from compare import CITIES, CITY_NAME, MEASUREMENT

# Label anchors mark whole regions. No individual probe coordinates are published.
REGIONS = {
    'Yukon': ('YT', -136, 64), 'Northwest Territories': ('NT', -119, 65),
    'Nunavut': ('NU', -94, 67), 'British Columbia': ('BC', -126, 54),
    'Alberta': ('AB', -115, 54), 'Saskatchewan': ('SK', -106, 53),
    'Manitoba': ('MB', -97, 54), 'Ontario': ('ON', -87, 50),
    'Québec': ('QC', -71, 52), 'Newfoundland and Labrador': ('NL', -59, 54),
    'New Brunswick': ('NB', -67, 47), 'Prince Edward Island': ('PE', -62.9, 46.4),
    'Nova Scotia': ('NS', -62, 44),
}


def project(lon, lat):
    # Polar azimuthal equidistant projection, central meridian 96° W.
    r, a = 90-lat, radians(lon+96)
    return r*sin(a), r*cos(a)


def outline(root):
    features = json.loads((root/'config/canada-provinces.geojson').read_text())['features']
    shapes = {}
    for feature in features:
        geom = feature['geometry']
        polygons = geom['coordinates'] if geom['type']=='MultiPolygon' else [geom['coordinates']]
        shapes[feature['properties']['name']] = [
            [project(*point[:2]) for point in ring] for rings in polygons for ring in rings]
    xs, ys = zip(*(p for rings in shapes.values() for ring in rings for p in ring))
    west,east,north,south = min(xs),max(xs),min(ys),max(ys)
    scale = min(580/(east-west), 390/(south-north))

    def screen(x,y):
        return (round(315+(x-(west+east)/2)*scale),
                round(215+(y-(north+south)/2)*scale))

    paths = {}
    for name, rings in shapes.items():
        path = []
        for ring in rings:
            pts = []
            for point in ring:
                xy = screen(*point)
                if not pts or xy != pts[-1]:
                    pts.append(xy)
            if len(set(pts))>=3:
                path.append('M'+' '.join(f'{x},{y}' for x,y in pts)+'Z')
        short, lon, lat = REGIONS[name]
        x,y = screen(*project(lon,lat))
        paths[name] = dict(short=short,x=x,y=y,path=''.join(path))
    return paths


def replay(current):
    probes = {}
    skipped = 0
    for row in sorted(current['records'], key=lambda r:r['timestamp']):
        if row.get('measurement')!=MEASUREMENT or row.get('root')!='K':
            continue
        if row['province'] not in REGIONS:
            skipped += 1
            continue
        probe = probes.setdefault(row['probe'],dict(id=row['probe'],asn=row['asn'],
            region=row['province'],samples=[]))
        name = row.get('instance')
        match = CITY_NAME.fullmatch(name.strip()) if name else None
        code = match[1].lower() if match else None
        probe['samples'].append(dict(id=row['id'],time=row['timestamp'],name=name,ms=row.get('rtt_ms'),
            code=code if code in CITIES else None))
    # Distinguish a region without a selected device from one whose selected
    # device returned no K-root records. Older inputs may lack selection data.
    selected = None
    if 'selected_probes' in current:
        selected = sorted({p['province'] for p in current['selected_probes']})
    return dict(selectedRegions=selected,captured=current["captured_at"],start=current['window_start'],end=current['window_end'],cities=CITIES,
                probes=list(probes.values()),skipped=skipped)


def write_replay(root,stage,current):
    # Preserve the worked example across daily refreshes. The underlying
    # measurement links still open the matching capture in the full explorer.
    source=root/'archive/2026-12/20261205T205535Z-2d3a9afb3114.json.gz'
    with gzip.open(source,'rt',encoding='utf-8') as stream:
        example=replay(json.load(stream))
    for name, obj in [('regions',outline(root)),('replay',replay(current)),('manitoba-example',example)]:
        (stage/'data'/f'{name}.json').write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')))
