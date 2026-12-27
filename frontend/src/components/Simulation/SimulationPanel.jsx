import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, X } from 'lucide-react';
import Select from '../Common/Select';
import LoadingSpinner from '../Common/LoadingSpinner';
import { useLoad } from '../../hooks/useLoad';
import { getSimulationOptions, getSimulationStatus, injectThreat } from '../../services/api';
import { number, userLabel } from '../../utils/format';

const defaults = (scenario) => Object.fromEntries((scenario?.parameters || []).map((param) => [param.id, param.default]));

const Step = ({ number: step, title, children }) => (
    <section>
        <h3 className="flex items-center gap-2.5 text-sm font-semibold mb-3">
            <span className="w-6 h-6 rounded-full bg-danger-fill text-white flex items-center justify-center text-xs font-bold">{step}</span>{title}
        </h3>
        {children}
    </section>
);

const Parameter = ({ param, value, onChange }) => {
    const id = `param-${param.id}`;
    return (
        <div>
            <div className="flex items-center justify-between text-xs font-medium mb-2">
                <label htmlFor={id}>{param.name}</label>
                {param.type === 'slider' && <span className="font-mono text-faint">{value} {param.unit || ''}</span>}
            </div>
            {param.type === 'slider' && <input id={id} type="range" min={param.min} max={param.max} step={1} value={value} onChange={(event) => onChange(Number(event.target.value))} className="w-full accent-danger-fill" />}
            {param.type === 'number' && <input id={id} type="number" min={param.min} max={param.max} value={value} onChange={(event) => onChange(event.target.value === '' ? '' : Number(event.target.value))} className="input-field w-full" />}
            {param.type === 'toggle' && <input id={id} type="checkbox" checked={value} onChange={(event) => onChange(event.target.checked)} className="w-4 h-4 accent-danger-fill" />}
            {param.type === 'dropdown' && <Select id={id} options={param.options.map((option) => ({ value: option, label: String(option) }))} value={value} onChange={onChange} className="w-full" />}
        </div>
    );
};

const Result = ({ result, onClose, onAgain }) => (
    <div className="p-8 text-center overflow-y-auto">
        <CheckCircle2 size={44} className="mx-auto text-good-fill" />
        <h3 className="text-lg font-bold mt-3">Test attack added</h3>
        <p className="text-sm text-faint mt-1">{number(result.added)} events were added to {userLabel(result.user)}.</p>
        <dl className="grid grid-cols-2 gap-3 my-6">
            {[['High-risk events', 'high_risk_events'], ['All events', 'total_events']].map(([label, field]) => (
                <div key={field} className="rounded-xl bg-hover p-4">
                    <dt className="label">{label}</dt>
                    <dd className="text-lg font-bold mt-1 text-strong">{number(result.before[field])} → {number(result.after[field])}</dd>
                </div>
            ))}
        </dl>
        <p className="text-xs text-faint mb-6">
            {result.after.high_risk_events > result.before.high_risk_events ? 'Vortex marked at least part of this attack as high risk.' : 'Vortex did not mark this attack as high risk.'}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
            <button type="button" onClick={onAgain} className="btn-secondary">Add another</button>
            <Link to={`/user/${result.user}`} onClick={onClose} className="btn-primary">Open {userLabel(result.user)}</Link>
        </div>
    </div>
);

/** Test Mode: adds a made-up attack to one user's history. */
const SimulationPanel = ({ onClose, onInjected }) => {
    const dialog = useRef(null);
    const { data: options, error } = useLoad(getSimulationOptions);
    const [filter, setFilter] = useState('');
    const [user, setUser] = useState(null);
    const [scenarioId, setScenarioId] = useState(null);
    const [parameters, setParameters] = useState(null);
    const [working, setWorking] = useState(false);
    const [failure, setFailure] = useState('');
    const [result, setResult] = useState(null);

    useEffect(() => { dialog.current.showModal(); }, []);

    const users = (options?.users || []).filter((id) => id.toLowerCase().includes(filter.trim().toLowerCase()));
    const target = users.includes(user) ? user : users[0];
    const scenario = scenarioId ?? Object.keys(options?.scenarios || {})[0];
    const values = parameters ?? defaults(options?.scenarios[scenario]);

    const inject = async () => {
        setWorking(true);
        setFailure('');
        try {
            const before = await getSimulationStatus(target);
            const response = await injectThreat({ user_id: target, scenario_id: scenario, parameters: values });
            const after = await getSimulationStatus(target);
            setResult({ user: target, added: response.events_injected, before, after });
            onInjected();
        } catch (problem) {
            setFailure(problem.response?.data?.detail || 'The Vortex server is not answering.');
        } finally {
            setWorking(false);
        }
    };

    return (
        <dialog
            ref={dialog}
            aria-labelledby="test-mode-title"
            onCancel={(event) => { event.preventDefault(); if (!working) onClose(); }}
            className="m-auto w-[calc(100%-32px)] max-w-xl max-h-[88dvh] card text-ink p-0 overflow-hidden backdrop:bg-black/50 open:flex flex-col"
        >
            <header className="flex items-start justify-between gap-4 px-6 py-4 border-b border-line">
                <div>
                    <h2 id="test-mode-title" className="text-lg font-bold">Test Mode</h2>
                    <p className="text-xs text-faint mt-0.5">Adds a made-up attack to a user&apos;s saved history. It can&apos;t be undone here.</p>
                </div>
                <button type="button" onClick={onClose} disabled={working} aria-label="Close" className="p-1.5 rounded-lg hover:bg-hover"><X size={18} /></button>
            </header>

            {error ? <p className="p-8 text-sm text-center text-faint">{error.response?.data?.detail || 'The Vortex server is not answering.'}</p>
                : !options ? <LoadingSpinner size={32} className="h-60" />
                    : result ? <Result result={result} onClose={onClose} onAgain={() => setResult(null)} /> : (
                        <>
                            <div className="flex-1 overflow-y-auto thin-scroll px-6 py-5 space-y-7">
                                <Step number={1} title="Choose a user">
                                    <div className="grid grid-cols-2 gap-3">
                                        <input type="search" value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Find a user" aria-label="Find a user" className="input-field min-w-0" />
                                        <Select label="User" options={users.map((id) => ({ value: id, label: userLabel(id) }))} value={target || ''} onChange={setUser} disabled={!users.length} className="w-full" />
                                    </div>
                                    {users.length === 0 && <p className="text-xs text-danger mt-2">No user matches.</p>}
                                </Step>
                                <Step number={2} title="Choose an attack">
                                    <div className="grid gap-2">
                                        {Object.entries(options.scenarios).map(([id, item]) => (
                                            <button key={id} type="button" aria-pressed={scenario === id} onClick={() => { setScenarioId(id); setParameters(null); }}
                                                className={`text-left rounded-xl border px-4 py-3 ${scenario === id ? 'border-danger-fill bg-danger-soft' : 'border-line hover:bg-hover'}`}>
                                                <span className="block text-[13px] font-semibold">{item.name}</span>
                                                <span className="block text-xs text-faint mt-0.5">{item.description}</span>
                                            </button>
                                        ))}
                                    </div>
                                </Step>
                                <Step number={3} title="Set its size">
                                    <div className="rounded-xl bg-hover p-4 space-y-5">
                                        {options.scenarios[scenario]?.parameters.map((param) => (
                                            <Parameter key={param.id} param={param} value={values[param.id]} onChange={(value) => setParameters({ ...values, [param.id]: value })} />
                                        ))}
                                    </div>
                                </Step>
                            </div>
                            <footer className="flex items-center justify-between gap-4 px-6 py-4 border-t border-line">
                                <p role="status" className={`text-xs ${failure ? 'text-danger' : 'text-faint'}`}>{failure || (working ? 'Adding the attack. This can take a minute.' : `Target: ${target ? userLabel(target) : 'none'}`)}</p>
                                <button type="button" onClick={inject} disabled={working || !target || Object.values(values).includes('')} className="btn-primary">{working ? 'Adding…' : 'Add attack'}</button>
                            </footer>
                        </>
                    )}
        </dialog>
    );
};

export default SimulationPanel;
