import sys
from pathlib import Path
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from compare import city_result, classify, summarize


def sample(*values):
    return summarize([dict(measurement=10301, root='K', probe=7, instance=value) for value in values])[7]


class ComparisonTest(unittest.TestCase):
    def test_missing_and_mixed_identifiers(self):
        self.assertEqual(classify(sample('x',None),sample('y')),'Different identifier')
        self.assertEqual(classify(sample('x|y'),sample('y')),'Multiple identifiers')
        self.assertEqual(classify(sample(None),sample('y')),'Insufficient answers')
        self.assertEqual(classify(None,sample('y')),'Insufficient answers')

    def test_city_codes_keep_hostname_changes_and_unknowns_distinct(self):
        miami = sample('ns1.us-mia.k.ripe.net', 'NS2.US-MIA.K.RIPE.NET.')
        maracaibo = sample('ns1.ve-mar.k.ripe.net')
        self.assertEqual(city_result(miami, sample('ns3.us-mia.k.ripe.net')), 'Same city code')
        self.assertEqual(city_result(miami, maracaibo), 'Different city code')
        self.assertEqual(city_result(sample('ns1.us-mia.k.ripe.net|ns1.ve-mar.k.ripe.net'), maracaibo), 'Multiple city codes')
        self.assertEqual(city_result(sample('ns1.ve-mar.k.ripe.net', 'ns1.ca-xyz.k.ripe.net'), maracaibo), 'Unmapped identifier')
        self.assertEqual(city_result(sample('ns1.ve-mar.k.ripe.net.invalid'), maracaibo), 'Unmapped identifier')
        self.assertEqual(city_result(sample(None), maracaibo), 'Insufficient answers')
