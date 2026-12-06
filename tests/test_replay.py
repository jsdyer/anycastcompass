from pathlib import Path
import json
import sys
import unittest

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from source import province
from replay import outline, replay, REGIONS


class ReplayTests(unittest.TestCase):
    def test_map_regions_and_complete_latest_capture(self):
        areas=outline(ROOT)
        self.assertEqual(set(areas),set(REGIONS))
        for area in areas.values():
            self.assertTrue(area['path'].startswith('M'))
            self.assertTrue(0<area['x']<630 and 0<area['y']<430)
        current=json.loads((ROOT/'data/current.json').read_text())
        k={r['id']:r for r in current['records'] if r['root']=='K' and r['measurement']==10301}
        data=replay(current)
        count=0
        for probe in data['probes']:
            for sample in probe['samples']:
                row=k[sample['id']]
                self.assertEqual((sample['name'],sample['ms'],sample['time']),
                                 (row['instance'],row['rtt_ms'],row['timestamp']))
                self.assertEqual(row['province'],probe['region'])
                count+=1
        self.assertEqual(count+data['skipped'],len(k))

    def test_pei_is_mapped_and_selection_is_distinct_from_observations(self):
        boundaries=json.loads((ROOT/'config/canada-provinces.geojson').read_text())['features']
        region=province([-63.2,46.3],boundaries)
        self.assertEqual(region,'Prince Edward Island')
        data=replay(dict(records=[],selected_probes=[dict(province=region)],
                         captured_at='',window_start='',window_end=''))
        self.assertEqual(data['selectedRegions'],[region])
        self.assertEqual(data['probes'],[])

    def test_unknown_missing_and_ambiguous_codes_have_no_endpoint(self):
        rows=[dict(id=str(i),root='K',measurement=10301,probe=1,asn=1,province='Ontario',
                   timestamp=str(i),instance=value) for i,value in enumerate(
                    [None,'ns1.xx-new.k.ripe.net','ns1.ca-van.k.ripe.net|ns1.ca-mtr.k.ripe.net','NS1.CA-VAN.K.RIPE.NET.'])]
        data=replay(dict(records=rows+[dict(rows[0],province='Unknown')],captured_at='',window_start='',window_end=''))
        self.assertEqual(data['skipped'],1)
        self.assertEqual([r['code'] for r in data['probes'][0]['samples']],[None,None,None,'ca-van'])
