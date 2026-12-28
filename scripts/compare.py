"""Pair K-root observations only across complete, equal-clock one-hour windows."""
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from html import escape
import gzip
import json
import re

MEASUREMENT = 10301
CASE_FILES = (
    'archive/2026-11/20261122T140020Z-32f243198594.json.gz',
    'archive/2026-12/20261204T144851Z-a6c74f24338f.json.gz',
)
# Verified against the RIPE NCC Hosted DNS inventory and K-root peering list.
CITIES = {
    'ca-mtr': 'Montréal, Canada',
    'ca-sak': 'Saskatoon, Canada',
    'ca-van': 'Vancouver, Canada',
    'it-pmo': 'Palermo, Italy',
    'nl-ams': 'Amsterdam, Netherlands',
    'us-mia': 'Miami, United States',
    'us-rno': 'Reno, United States',
    've-mar': 'Maracaibo, Venezuela',
}
CITY_NAME = re.compile(r'ns\d+\.([a-z]{2}-[a-z0-9]+)\.k\.ripe\.net\.?', re.IGNORECASE)


def summarize(records):
    probes = defaultdict(lambda: {'answers': set(), 'missing': 0, 'samples': 0})
    for row in records:
        if row.get('measurement') != MEASUREMENT or row.get('root') != 'K':
            continue
        group = probes[row['probe']]
        group['samples'] += 1
        value = row.get('instance')
        if isinstance(value,str) and value.strip():
            group['answers'].update(s for s in value.split('|') if s.strip())
        else:
            group['missing'] += 1
    return probes

def classify(a,b):
    if not a or not b or not a['answers'] or not b['answers']:
        return 'Insufficient answers'
    if len(a['answers']) != 1 or len(b['answers']) != 1:
        return 'Multiple identifiers'
    return 'Same identifier' if a['answers'] == b['answers'] else 'Different identifier'


def cities(group):
    codes = set()
    for value in group['answers']:
        name = CITY_NAME.fullmatch(value)
        code = name[1].lower() if name else None
        codes.add(code if code in CITIES else None)
    return codes


def city_result(a, b):
    if not a or not b or not a['answers'] or not b['answers']:
        return 'Insufficient answers'
    earlier, later = cities(a), cities(b)
    if None in earlier or None in later:
        return 'Unmapped identifier'
    if len(earlier) > 1 or len(later) > 1:
        return 'Multiple city codes'
    return 'Same city code' if earlier == later else 'Different city code'


def city_bars(probes):
    tally = Counter(code for probe in probes.values() for code in cities(probe) if code)
    if not tally:
        return '<p>No city codes could be matched in this window.</p>'
    rows = []
    for code, count in sorted(tally.items(), key=lambda item: (-item[1], CITIES[item[0]])):
        width = 100 * count / len(probes)
        rows.append(f'<li><span data-code="{code}">{escape(CITIES[code])} <small>{code}</small></span><strong>{count}</strong>'
                    f'<span class="city-track" aria-hidden="true"><i style="width:{width:.2f}%"></i></span></li>')
    return '<ul class="city-bars">' + ''.join(rows) + '</ul>'


def render_group(group):
    if not group:
        return 'No observations'
    names=', '.join(sorted(group['answers'])) or 'No usable identifier'
    codes = cities(group)
    labels = [CITIES[code] for code in sorted(c for c in codes if c)]
    if None in codes:
        labels.append('Unmapped identifier')
    place = f'<br><small class="city-names">{escape(" / ".join(labels))}</small>' if labels else ''
    return f'{escape(names)}{place}<br><small>{group["samples"]} samples · {group["missing"]} unanswered</small>'


def archive_sample(root, file):
    with gzip.open(root / file, 'rt') as stream:
        data = json.load(stream)
    if not data.get('window_start') or not data.get('window_end'):
        return None
    start = datetime.fromisoformat(data['window_start'])
    end = datetime.fromisoformat(data['window_end'])
    if end - start != timedelta(hours=1) or start.utcoffset() != timedelta(0) or start.minute or start.second:
        return None
    return start, summarize(data['records']), file


def compare_page(root, stage, history, current):
    by_hour={}
    pairs=[]
    for entry in reversed(history[-32:]):
        sample = archive_sample(root, entry['file'])
        if not sample:
            continue
        start = sample[0]
        if start.hour in by_hour:
            later=by_hour[start.hour]
            if later[0].date() != start.date():
                pairs.append((sample,later))
        by_hour[start.hour]=sample
        if len(pairs)>=6:
            break
    pairs.sort(key=lambda pair:pair[1][0],reverse=True)

    files = {entry['file'] for entry in history}
    case = tuple(archive_sample(root, file) for file in CASE_FILES) if all(file in files for file in CASE_FILES) else ()
    if case and all(case) and case[0][0].date() < case[1][0].date() and case[0][0].hour == case[1][0].hour and case not in pairs:
        pairs.append(case)

    choices=[]
    sections=[]
    statuses=['Same identifier','Different identifier','Multiple identifiers','Insufficient answers']
    for earlier,later in pairs:
        a,old,a_file=earlier
        b,new,b_file=later
        key=a.strftime('%Y%m%d%H')+'-'+b.strftime('%Y%m%d%H')
        label=f'{a.date()} and {b.date()}, {b.hour:02d}:00–{(b.hour+1)%24:02d}:00 UTC'
        choices.append(f'<a href="#pair-{key}">{label}</a>')
        counts=dict.fromkeys(statuses,0)
        changed_city = 0
        lines=[]
        for probe in sorted(old.keys()|new.keys()):
            state=classify(old.get(probe),new.get(probe))
            city = city_result(old.get(probe), new.get(probe))
            changed_city += city == 'Different city code'
            counts[state]+=1
            lines.append(f'<tr data-state="{state}" data-city="{city}"><th scope="row">{probe}</th><td>{render_group(old.get(probe))}</td><td>{render_group(new.get(probe))}</td><td>{state}<br><small class="city-result">{city}</small></td></tr>')
        count_line=' · '.join(f'{count} {state.lower()}' for state,count in counts.items())
        sections.append(f'''<section id="pair-{key}"><h2>{label}</h2><p><strong>{changed_city} probes with a different city code.</strong> {count_line}.</p><p><a href="../{escape(a_file)}">Earlier archive (.gz)</a> · <a href="../{escape(b_file)}">Later archive (.gz)</a></p>
        <div class="scroll" tabindex="0" aria-label="Comparison table"><table><thead><tr><th>RIPE probe</th><th>{a.date()}</th><th>{b.date()}</th><th>Identifier and city</th></tr></thead><tbody>{"".join(lines)}</tbody></table></div></section>''')
    options=''.join(f'<option>{s}</option>' for s in statuses)
    content=f'''        <div class="controls" id="filters" hidden><label>Identifier result<select id="state"><option value="">All outcomes</option>{options}</select></label><label>City result<select id="city"><option value="">All outcomes</option><option>Different city code</option><option>Same city code</option><option>Multiple city codes</option><option>Unmapped identifier</option><option>Insufficient answers</option></select></label><label>Probe number<input id="probe" type="search" inputmode="numeric"></label></div><p id="visible" role="status"></p>
    <details class="choose"><summary>Choose two dates</summary><nav aria-label="Available pairs">{" · ".join(choices) or "Waiting for two eligible windows at the same UTC hour."}</nav>
</details>
    {"".join(sections)}<details><summary>How the dates and cities are compared</summary><p>This comparison uses the existing <a href="https://atlas.ripe.net/api/v2/measurements/10301/">RIPE Atlas K-root DNS measurement 10301</a>. Public Canadian probes send hostname.bind TXT queries in the CHAOS class over IPv4 UDP to K-root. The answer identifies the responding root-server instance. Home recursive resolvers are outside this measurement.</p>
    <p>Pairs cover the same UTC hour on different dates. A changed identifier requires exactly one observed identifier on each side. A city change requires exactly one recognized city code on each side, even if several server names reported that code. Missing replies and unrecognized names have their own labels. The interval between samples is unobserved.</p>
</details><script type="module" src="filter.mjs?v=28"></script>'''
    page = stage / 'compare/index.html'
    page.write_text(page.read_text(encoding='utf-8').replace('@@CONTENT@@', content), encoding='utf-8')
    page = stage / 'index.html'
    feature = render_feature(current, case if case in pairs else ())
    page.write_text(page.read_text(encoding='utf-8').replace('<!-- kroot cities -->', feature), encoding='utf-8')


def render_feature(current, case):
    probes = summarize(current['records'])
    known = sum(any(code for code in cities(probe)) for probe in probes.values())
    start = current.get('window_start') or ''
    end = current.get('window_end') or ''
    window = f'{start[:10]} · {start[11:16]}–{end[11:16]} UTC. ' if start and end else ''
    note = ''
    if case:
        (a, old, _), (b, new, _) = case
        shifts = Counter((next(iter(cities(old[probe]))), next(iter(cities(new[probe]))))
                         for probe in old.keys() & new.keys()
                         if city_result(old[probe], new[probe]) == 'Different city code')
        if shifts:
            key = a.strftime('%Y%m%d%H') + '-' + b.strftime('%Y%m%d%H')
            movements = ' '.join(f'<li>{count} {"probe" if count == 1 else "probes"} · '
                                 f'{escape(CITIES[before])} → {escape(CITIES[after])}</li>'
                                 for (before, after), count in shifts.most_common())
            note = f'''<div class="city-example"><h3>Same probes, different replies</h3>
            <p>{a.date()} and {b.date()} · both sampled from {b.hour:02d}:00–{(b.hour+1)%24:02d}:00 UTC.</p>
            <ul>{movements}</ul><p>Each arrow compares two replies from the same probe. It does not trace the path between cities.</p><p><a href="./compare/?city=Different+city+code#pair-{key}">Inspect the matched probe records →</a></p></div>'''
    return f'''<section class="kroot-cities" id="cities" aria-labelledby="kroot-city-title"><div>
    <h2 id="kroot-city-title">Where did K-root replies come from?</h2>
    <p>{escape(window)}{known} of {len(probes)} probes with observations reported at least one recognized city code. A probe can appear in more than one city.</p><p id="city-help" hidden>Select a city to see its replies in the latest capture.</p>
    {city_bars(probes)}</div><div>{note}
    <p><a href="https://hosted-dns.ripe.net/nodes/">RIPE NCC hosted nodes</a> · <a href="https://www.ripe.net/analyse/dns/k-root/k-root-peering-policy/">RIPE NCC core node codes</a></p>
    <p><a href="./compare/">Compare K-root observation windows →</a></p></div></section>'''
