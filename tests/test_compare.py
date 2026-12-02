import sys
from pathlib import Path
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from compare import classify,summarize

class ComparisonTest(unittest.TestCase):
    def test_missing_and_mixed_identifiers(self):
        def sample(*values):
            return summarize([dict(measurement=10301,root='K',probe=7,instance=v) for v in values])[7]
        self.assertEqual(classify(sample('x',None),sample('y')),'Different identifier')
        self.assertEqual(classify(sample('x|y'),sample('y')),'Multiple identifiers')
        self.assertEqual(classify(sample(None),sample('y')),'Insufficient answers')
        self.assertEqual(classify(None,sample('y')),'Insufficient answers')
