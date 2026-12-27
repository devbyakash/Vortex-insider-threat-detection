"""The explanation in simple words: true facts, and an AI text that can't change them."""

import os
import sys

import pandas as pd
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from src.ai_explainer import (AlertExplainer, Unavailable, connect, facts_of, meaning, problem_with, size, summary)

HISTORY = pd.DataFrame({'file_access_count': [5, 6, 7, 6, 6], 'upload_size_mb': [2.0, 2.6, 3.0, 2.6, 2.6]})
QUIET = {'event_id': 'user_035_1', 'user_id': 'user_035', 'timestamp': '2025-06-11 10:00:00', 'risk_level': 'High',
         'file_access_count': 6, 'sensitive_file_access': 0, 'upload_size_mb': 2.5, 'external_ip_connection': 0,
         'is_off_hours': 0, 'is_weekend': 0, 'event_count_24h_zscore': 0.1, 'total_files_24h_zscore': 0.1}
THEFT = {**QUIET, 'timestamp': '2025-06-11 22:51:00', 'is_off_hours': 1, 'file_access_count': 33,
         'sensitive_file_access': 1, 'upload_size_mb': 1130.0}
GOOD = ("The user was active at 22:51, outside normal hours (08:00 to 18:00). They opened 33 files, some of which were "
        "sensitive, but they usually open about 6. They uploaded 1.1 GB of data, but they usually upload about 2.6 MB.")


def kinds(event):
    return [f.kind for f in facts_of(event, HISTORY)]


def test_facts_use_the_users_own_normal():
    assert kinds(QUIET) == []
    assert kinds(THEFT) == ['hours', 'files', 'sensitive', 'upload']
    assert kinds({**QUIET, 'timestamp': '2025-06-14 10:00:00', 'is_weekend': 1, 'external_ip_connection': 1,
                  'event_count_24h_zscore': 2.5}) == ['weekend', 'outside', 'busy']
    text = summary(facts_of(THEFT, HISTORY), 'High')
    for part in ('22:51', '33 files', 'about 6', 'sensitive', '1.1 GB', '2.6 MB'):
        assert part in text


def test_sizes_are_readable():
    assert [size(n) for n in (2.55, 42.4, 999, 1130)] == ['2.5 MB', '42 MB', '999 MB', '1.1 GB']


def test_a_correct_rewrite_passes():
    assert problem_with(GOOD, facts_of(THEFT, HISTORY)) is None


@pytest.mark.parametrize('old, new', [
    ('33 files', '34 files'),                              # Wrong number
    ('1.1 GB', '1.1 MB'),                                  # Wrong unit
    ('at 22:51', 'at night'),                              # Number left out
    ('some of which were sensitive, ', ''),                # Fact left out
    ('They uploaded 1.1 GB of data, but they usually upload about 2.6 MB.', ''),
    ('opened 33 files', 'usually open 33 files'),          # Normal and now mixed up
    ('at 22:51', 'on a Sunday at 22:51'),                  # Invented day
    ('of data', 'of data to an external address'),         # Invented connection
    ('of data', 'of data by email'),                       # Invented way
    ('They uploaded', 'They stole'), ('They uploaded', 'They probably uploaded'),
    ('The user was active', 'The user was at home'), ('The user was', 'He was'), ('They opened', 'They did not open'),
])
def test_a_changed_rewrite_is_refused(old, new):
    assert old in GOOD
    assert problem_with(GOOD.replace(old, new), facts_of(THEFT, HISTORY)) is not None


def test_ai_text_is_used_and_remembered():
    asked = []
    explainer = AlertExplainer(lambda prompt, *_: asked.append(prompt) or GOOD + " The user is at home. The user is at")
    first, again = explainer.explain(THEFT, HISTORY), explainer.explain(THEFT, HISTORY)
    assert first == again and len(asked) == 1
    assert first['by_ai'] and first['summary'].startswith('User 035 was active at 22:51')
    assert first['summary'].endswith('about 2.6 MB.')        # The rambling after it is cut off
    assert '035' not in asked[0]                            # The model never sees who it is


def unreachable(*_):
    raise Unavailable('refused')


@pytest.mark.parametrize('ask, reason', [(None, 'off'), (unreachable, 'unavailable'),
                                         (lambda *_: 'They stole 99 files.', 'refused')])
def test_fixed_text_when_the_ai_cant_be_used(ask, reason):
    result = AlertExplainer(ask).explain(THEFT, HISTORY)
    assert not result['by_ai'] and result['reason'] == reason
    assert '33 files' in result['summary'] and 'stole' not in result['summary']


def test_nothing_unusual_doesnt_need_the_ai():
    result = AlertExplainer(unreachable).explain({**QUIET, 'risk_level': 'Low'}, HISTORY)
    assert result['reason'] == 'short'
    assert 'nothing you need to do' in result['meaning']


def test_meaning_never_accuses():
    text = meaning(facts_of(THEFT, HISTORY), 'High')
    assert 'can look like' in text and 'may be a good reason' in text


def test_the_model_must_be_on_this_pc():
    assert connect(model='off') is None
    for url, model in (('http://example.com:11434', 'llama3.2:3b'), ('http://127.0.0.1:11434', 'big:cloud')):
        with pytest.raises(ValueError):
            connect(url, model)
