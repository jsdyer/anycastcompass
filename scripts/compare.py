"""Pair K-root observations only across complete, equal-clock one-hour windows."""
from collections import defaultdict
from datetime import datetime, timedelta
from html import escape
import gzip
import json

MEASUREMENT = 10301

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

def render_group(group):
    if not group:
        return 'No observations'
    names=', '.join(sorted(group['answers'])) or 'No usable identifier'
    return f'{escape(names)}<br><small>{group["samples"]} samples · {group["missing"]} unanswered</small>'

def compare_page(root,stage,history):
    by_hour={}
    pairs=[]
    for entry in reversed(history[-32:]):
        with gzip.open(root/entry['file'],'rt') as stream:
            data=json.load(stream)
        if not data.get('window_start') or not data.get('window_end'):
            continue
        start=datetime.fromisoformat(data['window_start'])
        end=datetime.fromisoformat(data['window_end'])
        if end-start != timedelta(hours=1) or start.utcoffset()!=timedelta(0) or start.minute or start.second:
            continue
        sample=(start,summarize(data['records']),entry['file'])
        if start.hour in by_hour:
            later=by_hour[start.hour]
            if later[0].date() != start.date():
                pairs.append((sample,later))
        by_hour[start.hour]=sample
        if len(pairs)>=6:
            break
    pairs.sort(key=lambda pair:pair[1][0],reverse=True)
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
        lines=[]
        for probe in sorted(old.keys()|new.keys()):
            state=classify(old.get(probe),new.get(probe))
            counts[state]+=1
            lines.append(f'<tr data-state="{state}"><th scope="row">{probe}</th><td>{render_group(old.get(probe))}</td><td>{render_group(new.get(probe))}</td><td>{state}</td></tr>')
        count_line=' · '.join(f'{count} {state.lower()}' for state,count in counts.items())
        sections.append(f'''<section id="pair-{key}"><h2>{label}</h2><p>{count_line}.</p><p><a href="../{escape(a_file)}">Earlier archive (.gz)</a> · <a href="../{escape(b_file)}">Later archive (.gz)</a></p>
        <div class="scroll" tabindex="0" aria-label="Comparison table"><table><thead><tr><th>RIPE probe</th><th>{a.date()}</th><th>{b.date()}</th><th>Observed result</th></tr></thead><tbody>{"".join(lines)}</tbody></table></div></section>''')
    options=''.join(f'<option>{s}</option>' for s in statuses)
    content=f'''<p>This comparison uses the existing <a href="https://atlas.ripe.net/api/v2/measurements/10301/">RIPE Atlas K-root DNS measurement 10301</a>. Public Canadian probes send hostname.bind TXT queries in the CHAOS class over IPv4 UDP to K-root. The answer identifies the responding root-server instance. Home recursive resolvers are outside this measurement.</p>
    <p>Pairs cover the same UTC hour on different dates. A changed identifier requires exactly one observed identifier on each side. Missing replies are counted separately. The interval between samples is unobserved.</p>
    <nav aria-label="Available pairs">{" · ".join(choices) or "Waiting for two eligible windows at the same UTC hour."}</nav>
    <div class="controls" id="filters" hidden><label>Show results<select id="state"><option value="">All outcomes</option>{options}</select></label><label>Probe number<input id="probe" type="search" inputmode="numeric"></label></div><p id="visible" role="status"></p>{"".join(sections)}<script type="module" src="filter.mjs"></script>'''
    page=stage/'compare/index.html'
    page.write_text(page.read_text().replace('@@CONTENT@@',content))
