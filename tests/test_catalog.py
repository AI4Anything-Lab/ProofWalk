import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from catalog import index_source, mask_comments, read_source


class SourceIndexTest(unittest.TestCase):
    def test_mask_offsets(self):
        text = 'abc /- a /- b -/ c\n -/ "-- hi" -- xy\ndef z := 3'
        masked = mask_comments(text)
        self.assertEqual(len(text), len(masked))
        self.assertEqual(text.index("def z"), masked.index("def z"))
        self.assertEqual(masked.split(), ["abc", "def", "z", ":=", "3"])

    def test_local_references(self):
        sample = """public import Mathlib
/- import Fake
  /- theorem wrong := bad -/
-/
def irrelevant := 9
private def helper := 7
lemma middle : True := by
  -- irrelevant
  let exampleName := "irrelevant"
  have := helper
  trivial
theorem final : True := middle
theorem after : True := final
"""
        nodes, edges = index_source(sample, 'final')
        self.assertEqual([n['label'] for n in nodes], ['final', 'helper', 'middle', 'Mathlib'])
        self.assertEqual(edges, [['helper', 'middle'], ['middle', 'final']])
        self.assertEqual(nodes[0]['line'], 12)
        with self.assertRaises(ValueError):
            index_source(sample, 'wrong')

    def test_limit_and_dependency_beyond_excerpt(self):
        sample = "def earlier := 1\ntheorem result : True := by\n" + "  skip\n" * 80 + "  have := earlier\n  trivial\n"
        nodes, edges = index_source(sample, 'result')
        self.assertTrue(nodes[0]['truncated'])
        self.assertEqual(len(nodes[0]['code'].splitlines()), 64)
        self.assertEqual(edges, [['earlier', 'result']])

    def test_modified_snapshot_and_revision_rejected(self):
        pins = json.loads((ROOT / 'sources.lock.json').read_text())
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            path = root / 'erdos-397' / '397.lean'
            path.parent.mkdir()
            path.write_text('changed')
            for pin in [pins['erdos-397'], {'commit': '0'*40}]:
                with self.assertRaises(ValueError):
                    read_source(root, 'erdos-397', '397.lean', pin)
