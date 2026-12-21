"""The shared cases (../../tests/cases.json): the Python and JavaScript packages must give the same answer."""
import json
from pathlib import Path

import pytest

from terma_wylie import convert_mixed, to_wylie_mixed

CASES = json.loads((Path(__file__).resolve().parents[2] / 'tests' / 'cases.json').read_text(encoding='utf-8'))['cases']


@pytest.mark.parametrize('case', CASES, ids=[c['id'] for c in CASES])
def test_case(case):
    got = convert_mixed(case['input']) if case['dir'] == 'w2t' else to_wylie_mixed(case['input'])
    assert got == case['want'], case['input']
