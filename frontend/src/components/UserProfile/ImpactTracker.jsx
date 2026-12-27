import { useState } from 'react';
import { number, score, signed } from '../../utils/format';

const ROWS = [
    { key: 'total_events', label: 'Total events', format: number, digits: 0 },
    { key: 'high_risk_events', label: 'High-risk events', format: number, digits: 0 },
    { key: 'avg_anomaly_score', label: 'Average score', format: (value) => score(value, 4), digits: 4 },
    { key: 'baseline_score', label: 'Baseline score', format: (value) => score(value, 4), digits: 4 },
];

const read = (key) => {
    try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
};

/** Compares the user's numbers before and after an attack added in Test Mode. */
const ImpactTracker = ({ userId, status }) => {
    const key = `vortex-before-${userId}`;
    const [before, setBefore] = useState(() => read(key));

    const save = (value) => {
        try {
            if (value) sessionStorage.setItem(key, JSON.stringify(value));
            else sessionStorage.removeItem(key);
        } catch { /* storage is blocked, so this lasts until the page closes */ }
        setBefore(value);
    };

    return (
        <section id="impact" className="card px-6 py-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                    <h2 className="text-[15px] font-semibold text-strong">Test attack impact</h2>
                    <p className="text-xs text-faint mt-0.5">
                        {before ? 'Snapshot saved. Add an attack in Test Mode to see what changes.' : 'Save a snapshot, then add an attack in Test Mode to see what changes.'}
                    </p>
                </div>
                <div className="flex gap-2">
                    <button type="button" onClick={() => save(status)} className="btn-secondary">{before ? 'Save again' : 'Save snapshot'}</button>
                    {before && <button type="button" onClick={() => save(null)} className="btn-secondary">Clear</button>}
                </div>
            </div>
            <dl className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {ROWS.map(({ key: field, label, format, digits }) => {
                    const change = before ? status[field] - before[field] : 0;
                    return (
                        <div key={field} className="rounded-xl bg-hover px-4 py-3">
                            <dt className="label">{label}</dt>
                            <dd className="text-lg font-bold text-strong mt-1">
                                {format(status[field])}
                                {change !== 0 && <span className={`ml-2 text-xs ${change > 0 ? 'text-danger' : 'text-good'}`}>{signed(change, digits)}</span>}
                            </dd>
                            {before && <dd className="text-[11px] text-faint">Before: {format(before[field])}</dd>}
                        </div>
                    );
                })}
            </dl>
        </section>
    );
};

export default ImpactTracker;
