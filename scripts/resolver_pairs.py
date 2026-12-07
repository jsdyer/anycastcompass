"""Rebuild the December 2026 comparison from public RIPE Atlas measurements."""
from pathlib import Path
import base64, datetime, json, math, statistics, sys, urllib.request
ROOT=Path(__file__).resolve().parents[1]
FOLDER=ROOT/'web/resolvers'
TARGETS={43869257:('8.8.8.8',4,False),44040749:('9.9.9.9',4,False),
         44137248:('9.9.9.9',4,True),156155996:('2606:4700:4700::1111',6,None),
         156156173:('2620:fe::fe',6,None)}
START=1796083200
STOP=1796601600

def answer(row):
    result=row.get('result') or {}
    try:
        data=base64.b64decode(result['abuf'],validate=True)
        rt=float(result['rt'])
        if len(data)<12 or not data[2]&128 or not math.isfinite(rt) or rt<0:return None
        code=data[3]&15
        return [round(rt,3),code,bool(code==0 and int.from_bytes(data[6:8],'big') and not data[2]&2)]
    except (KeyError,ValueError,TypeError):
        return None

def reduce_rows(groups,files):
    output={}
    for mid,(ip,af,rd) in TARGETS.items():
        for row in files[mid]:
            probe=str(row['prb_id'])
            ts=row['timestamp']
            if probe not in groups or not START<=ts<STOP or row.get('af')!=af or row.get('proto')!='UDP' or row.get('dst_addr')!=ip:continue
            if row.get('msm_id')!=mid:raise ValueError('measurement mismatch')
            reply=answer(row)
            if reply and rd is not None and bool(base64.b64decode(row['result']['abuf'])[2]&1)!=rd:
                raise ValueError('unexpected recursion flag')
            key=(groups[probe],probe,(ts-START)//86400)
            item=output.setdefault(key,{})
            if mid in item:raise ValueError('expected at most one observation per UTC day')
            item[mid]=[ts,reply]
    return [list(k)+[v] for k,v in sorted(output.items())]

if __name__=='__main__':
    groups=json.loads((FOLDER/'probes.json').read_text())
    def read(mid):
        if len(sys.argv)>1:return json.loads((Path(sys.argv[1])/str(mid)).read_text())
        url=f'https://atlas.ripe.net/api/v2/measurements/{mid}/results/?start={START}&stop={STOP}&probe_ids='+','.join(groups)
        with urllib.request.urlopen(url,timeout=80) as r:return json.load(r)
    rows=reduce_rows(groups,{mid:read(mid) for mid in TARGETS})
    (FOLDER/'observations.json').write_text('[\n'+',\n'.join(json.dumps(x) for x in rows)+'\n]\n')
