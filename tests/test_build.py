import json
import pathlib
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'bank'))
import build  # noqa: E402


class TestBuildLexicon(unittest.TestCase):
    def _parse(self, *texts):
        lex, items, warns = {}, [], []
        with tempfile.TemporaryDirectory() as td:
            for idx, txt in enumerate(texts):
                p = pathlib.Path(td) / f'f{idx}.txt'
                p.write_text(txt, encoding='utf-8')
                build.parse_file(p, lex, items, warns)
        return lex, items, warns

    def test_fails_on_unflagged_lemma_change(self):
        f1 = "# g1 | Test\n## g1a | home\n@ Talo on iso. = The house is big. || A || B\n- Talo | talo | house\n- on | olla | is\n- iso | big\n"
        f2 = "# y2a | Test2\n## y2a-a | home\n@ Talo on iso. = The house is big. || A || B\n- on | is\n"
        with self.assertRaises(SystemExit) as cm:
            self._parse(f1, f2)
        self.assertEqual(cm.exception.code, 1)

    def test_local_homograph_and_spoken_do_not_leak(self):
        f1 = (
            "# c1a | Test\n## c1a-a | people\n"
            "@ Se on Anna. = It is Anna. || A || B\n"
            "- Se | se | it\n- on | olla | is\n- Anna | Anna | Anna\n"
        )
        f2 = (
            "# y3k | Spoken\n## y3k-a | people\n"
            "@ Se on täällä. = He is here. || A || B\n"
            "~ Hän on täällä.\n"
            "- Se | hän | he / she | Se:sp:hän → se\n"
            "- täällä | here\n"
            "@ Anna se. = Give it. || A || B\n"
            "-! Anna | antaa | give! | An|n:gr:nt → nn|a\n"
        )
        f3 = (
            "# y3l | Written\n## y3l-a | people\n"
            "@ Se on Anna. = It is Anna. || A || B\n"
        )
        lex, items, _ = self._parse(f1, f2, f3)
        # In y3k, Se is spoken 'hän' and Anna is 'antaa'
        self.assertEqual(items[1]['words'][0]['lemma'], 'hän')
        self.assertEqual(items[2]['words'][0]['lemma'], 'antaa')
        # In y3l, neither override leaked
        self.assertEqual(items[3]['words'][0]['lemma'], 'se')
        self.assertEqual(items[3]['words'][0]['gloss'], 'it')
        self.assertEqual(items[3]['words'][2]['lemma'], 'Anna')
        self.assertEqual(lex['se']['lemma'], 'se')
        self.assertEqual(lex['anna']['lemma'], 'Anna')

    def test_gloss_override_warns_and_does_not_leak(self):
        f1 = (
            "# g1 | Test\n## g1a | food\n"
            "@ Maksaa. = It costs. || A || B\n"
            "- Maksaa | maksaa | it costs\n"
        )
        f2 = (
            "# g2 | Test2\n## g2a | food\n"
            "@ Maksaa. = To pay. || A || B\n"
            "- Maksaa | maksaa | to pay\n"
            "@ Maksaa. = It costs again. || A || B\n"
        )
        lex, items, warns = self._parse(f1, f2)
        self.assertEqual(len(warns), 1)
        self.assertEqual(items[1]['words'][0]['gloss'], 'to pay')
        self.assertEqual(items[2]['words'][0]['gloss'], 'it costs')
        self.assertEqual(lex['maksaa']['gloss'], 'it costs')


class TestCompiledBank(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        raw = (ROOT / 'bank.js').read_text(encoding='utf-8')
        # Supports both plain bank.js and Phase 4 slimmed bank.js (with FWW_RULES prefix)
        marker = 'window.FWW_BANK = '
        idx = raw.index(marker) + len(marker)
        end = raw.rindex(';')
        cls.bank = json.loads(raw[idx:end])

    def test_on_always_has_lemma_olla(self):
        bad = [
            s['id']
            for s in self.bank
            if any(w['text'].lower() == 'on' and w['lemma'] != 'olla' for w in s['words'])
        ]
        self.assertEqual(bad, [], f"Sentences with non-'olla' lemma for 'on': {bad[:10]}")

    def test_olla_segmentation_is_consistent(self):
        bad = []
        for s in self.bank:
            for w in s['words']:
                if (w.get('lemma') or '').lower() != 'olla':
                    continue
                parts = w.get('parts', [])
                if not parts:
                    continue
                first = parts[0]['t'].lower()
                if first == 'ole' or first == 'ova':
                    bad.append((s['id'], w['text'], [p['t'] for p in parts]))
        self.assertEqual(bad, [], f"Inconsistent olla segmentation: {bad[:10]}")

    def test_written_se_is_not_spoken_han(self):
        bad = [
            s['id']
            for s in self.bank
            if not s.get('spoken')
            and any(w['text'].lower() == 'se' and w['lemma'].lower() == 'hän' for w in s['words'])
        ]
        self.assertEqual(bad, [], f"Non-spoken sentences where 'se' has lemma 'hän': {bad}")

    def test_parts_join_to_surface_text(self):
        for s in self.bank:
            for w in s['words']:
                joined = ''.join(p['t'] for p in w['parts'])
                self.assertEqual(joined, w['text'], f"{s['id']}: parts '{joined}' != '{w['text']}'")

    def test_unique_ids(self):
        ids = [s['id'] for s in self.bank]
        self.assertEqual(len(ids), len(set(ids)))

    def test_chapter_units_have_min_sentences_and_balanced_pattern_ratio(self):
        by_unit = {}
        for s in self.bank:
            if s['unit'].startswith('c'):
                by_unit.setdefault(s['unit'], []).append(s)
        self.assertGreaterEqual(len(by_unit), 19)
        for uid, items in sorted(by_unit.items()):
            self.assertGreaterEqual(len(items), 10, f"Chapter unit {uid} has only {len(items)} sentences (< 10)")
            gen_n = sum(1 for x in items if x.get('gen'))
            self.assertLessEqual(gen_n / len(items), 0.55, f"Chapter unit {uid} has too many pattern sentences ({gen_n}/{len(items)})")


if __name__ == '__main__':
    unittest.main()
