import Icon from '../Common/Icon';

const HABITS = [
    { key: 'off_hours', emoji: '☀️', label: 'Off-Hours Activity' },
    { key: 'sensitive_files', emoji: '🔒', label: 'Sensitive File Access' },
    { key: 'external_connections', emoji: '⚡', label: 'External Connections' },
    { key: 'weekend', emoji: '📅', label: 'Weekend Activity' },
];
const percent = (share) => `${(share * 100).toFixed(1)}%`;

/** How often the user does each thing, next to the average of all users. */
const BehavioralDNA = ({ habits }) => (
    <section className="card !rounded-2xl px-6 py-5 min-h-[287px]">
        <div className="flex items-center justify-between mb-4">
            <h2 className="text-[15px] font-semibold text-strong">Behavioral DNA</h2>
            <Icon name="bars" />
        </div>
        <ul className="space-y-[17px]">
            {HABITS.filter(({ key }) => habits[key]).map(({ key, emoji, label }) => {
                const { user, org } = habits[key];
                const times = org ? user / org : 1;
                const high = times >= 1.5;
                return (
                    <li key={key}>
                        <div className="flex justify-between text-xs font-medium">
                            <span className="text-strong"><span aria-hidden="true" className="mr-1.5">{emoji}</span>{label}</span>
                            <span className={`font-semibold ${high ? 'text-danger' : 'text-good'}`}>{high ? `${times.toFixed(1)}× avg` : 'normal'}</span>
                        </div>
                        <div className="flex items-center gap-3 mt-1.5 text-[11px]">
                            <span className="w-[78px] text-muted">You: <b className="text-strong">{percent(user)}</b></span>
                            <span className="relative flex-1 h-[3px] rounded bg-selected">
                                <span className={`absolute inset-y-0 left-0 rounded ${high ? 'bg-[#dc2626]' : 'bg-[#16a34a]'}`} style={{ width: `${Math.max(user * 100, 1)}%` }} />
                                <span className={`absolute -top-[2px] w-[3px] h-[7px] rounded-full ${high ? 'bg-[#dc2626]' : 'bg-[#16a34a]'}`} style={{ left: `${user * 100}%` }} />
                            </span>
                            <span className="w-[66px] text-right text-faint">avg {percent(org)}</span>
                        </div>
                    </li>
                );
            })}
        </ul>
    </section>
);

export default BehavioralDNA;
