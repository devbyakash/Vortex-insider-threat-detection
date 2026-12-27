"""
Regression tests for how detectors read anomaly scores.

Scores are the negated Isolation Forest decision function: normal events are about
-0.2 to -0.05, and anything above 0 is flagged by the model.
"""

import os
import sys
from datetime import datetime, timedelta

import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from src.event_chains import EventChainDetector
from src.feature_engineer import normalize_features
from src.risk_trajectory import RiskTrajectory
from src.temporal_patterns import TemporalPatternDetector
from src.user_profile import UserProfile
from src.xai_explainer import AttackNarrative, get_threat_level

START = datetime(2025, 1, 1, 9)  # Far in the past, like the generated data


def make_events(medium_share=0.15, days=60, per_day=15, seed=0):
    rng = np.random.default_rng(seed)
    rows = []
    for day in range(days):
        for n in range(per_day):
            medium = rng.random() < medium_share
            rows.append({
                'event_id': f'{day}_{n}',
                'user_id': 'U',
                'timestamp': START + timedelta(days=day, minutes=30 * n),
                'file_access_count': int(rng.integers(1, 11)),
                'upload_size_mb': rng.uniform(0.1, 5),
                'sensitive_file_access': 0,
                'external_ip_connection': int(rng.random() < 0.25),
                'is_off_hours': 0,
                'anomaly_score': rng.uniform(-0.07, -0.01) if medium else rng.uniform(-0.2, -0.07),
                'risk_level': 'Medium' if medium else 'Low',
            })
    return pd.DataFrame(rows)


def attack_events(start):
    """Sensitive access, then an external connection, then a large upload."""
    base = {'user_id': 'U', 'file_access_count': 5, 'upload_size_mb': 1.0, 'sensitive_file_access': 0,
            'external_ip_connection': 0, 'is_off_hours': 0, 'anomaly_score': 0.12, 'risk_level': 'High'}
    return pd.DataFrame([
        {**base, 'event_id': 'a1', 'timestamp': start, 'sensitive_file_access': 5},
        {**base, 'event_id': 'a2', 'timestamp': start + timedelta(minutes=5), 'external_ip_connection': 1},
        {**base, 'event_id': 'a3', 'timestamp': start + timedelta(minutes=13), 'upload_size_mb': 1000.0},
    ])


def pattern_types(events):
    return [p['type'] for p in TemporalPatternDetector('U', events).get_patterns()]


@pytest.mark.parametrize('seed', range(20))
def test_typical_user_is_not_flagged(seed):
    events = make_events(seed=seed)
    trajectory = RiskTrajectory('U', events)

    assert pattern_types(events) == []
    assert EventChainDetector('U', events).get_chains() == []
    assert not trajectory.is_escalating
    assert trajectory.trend == 'stable'
    assert trajectory.cumulative_risk == 0.0


def test_low_and_slow_user_is_flagged():
    assert 'low_and_slow' in pattern_types(make_events(medium_share=0.45))


def test_drift_and_spike_work_on_historical_data():
    events = make_events()
    last_week = events['timestamp'] > events['timestamp'].max() - timedelta(days=7)
    events.loc[last_week, 'upload_size_mb'] *= 5
    assert 'behavioral_drift' in pattern_types(events)

    busy = pd.concat([make_events(per_day=2), make_events(per_day=20).tail(60)], ignore_index=True)
    assert 'frequency_spike' in pattern_types(busy)


def test_attack_is_one_chain_and_raises_risk():
    events = make_events()
    combined = pd.concat([events, attack_events(events['timestamp'].max() + timedelta(days=1))], ignore_index=True)
    chains = EventChainDetector('U', combined).get_chains()

    assert len(chains) == 1
    assert [e['event_id'] for e in chains[0]['events']] == ['a1', 'a2', 'a3']
    assert chains[0]['chain_risk'] == pytest.approx(3 * 0.12 * 2.0)
    assert RiskTrajectory('U', combined).cumulative_risk > 0


def test_blank_flags_do_not_count_as_true():
    """Injecting a simulated attack adds columns that are blank for all other events."""
    events = make_events()
    events['is_off_hours'] = (events['timestamp'].dt.hour >= 14).astype(int)
    for col in ['privilege_escalation', 'admin_action', 'is_unusual_login']:
        events[col] = np.nan
    assert EventChainDetector('U', events).get_chains() == []


def test_running_risk_decays_and_matches_current_risk():
    events = pd.DataFrame({
        'timestamp': [START, START + timedelta(days=7), START + timedelta(days=8)],
        'anomaly_score': [0.2, -0.1, -0.1],
    })
    trajectory = RiskTrajectory('U', events, decay_half_life=7)
    levels = [d['running_cumulative_risk'] for d in trajectory.trajectory_data]

    assert levels[:2] == pytest.approx([0.2, 0.1])
    assert levels[-1] == pytest.approx(trajectory.cumulative_risk, abs=1e-4)


def test_raw_counts_survive_feature_engineering():
    raw = pd.DataFrame({c: [1.0, 2.0, 6.0] for c in [
        'file_access_count', 'upload_size_mb', 'total_files_24h', 'avg_upload_24h', 'event_count_24h']})
    features = normalize_features(raw)

    assert features['file_access_count'].tolist() == [1.0, 2.0, 6.0]
    assert features['upload_size_mb'].tolist() == [1.0, 2.0, 6.0]
    assert 'file_access_count_zscore' in features


def test_baseline_uses_real_counts_and_has_no_nan():
    assert 4 < UserProfile('U', make_events()).baseline['avg_files_accessed'] < 7
    assert UserProfile('U', make_events().head(1)).baseline['std_files_accessed'] == 0.0


def test_threat_level_follows_the_score_not_shap_size():
    scores = pd.Series(np.linspace(-0.2, 0.2, 1001))
    assert [get_threat_level(s, scores) for s in (0.199, 0.185, 0.13, -0.1)] == ['CRITICAL', 'HIGH', 'MODERATE', 'LOW']

    shap = [{'feature': 'is_off_hours', 'value_at_risk': 1.0, 'shap_contribution': -1.4, 'is_high_risk_contributor': True}]
    assert 'MODERATE' in AttackNarrative.generate(shap, threat_level='MODERATE')
    assert 'CRITICAL' not in AttackNarrative.generate(shap, threat_level='MODERATE')
