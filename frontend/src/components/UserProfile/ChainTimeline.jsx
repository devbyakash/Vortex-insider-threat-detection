import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import FormattedText from '../Common/FormattedText';
import RiskBadge from '../Common/RiskBadge';
import { dateTime, duration, score, userLabel } from '../../utils/format';

const ChainTimeline = ({ chain, showUser = false }) => {
    const [open, setOpen] = useState(false);
    return (
        <article className="card card-md overflow-hidden self-start">
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="w-full text-left px-6 py-5 hover:bg-hover">
                <span className="flex items-center gap-3">
                    <RiskBadge level={chain.severity} />
                    {showUser && <span className="text-xs font-semibold text-muted">{userLabel(chain.user_id)}</span>}
                    <ChevronDown size={18} className={`ml-auto text-faint transition-transform ${open ? 'rotate-180' : ''}`} />
                </span>
                <span className="block text-[15px] font-semibold text-strong mt-2.5">{chain.pattern_name}</span>
                <span className="block text-xs text-faint mt-1">{chain.pattern_description}</span>
                <span className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium text-muted mt-3">
                    <span>{dateTime(chain.start_time)}</span>
                    <span>{chain.event_count} events</span>
                    <span>{duration(chain.duration_hours)}</span>
                    <span>Chain risk {score(chain.chain_risk, 2)}</span>
                </span>
            </button>

            {open && (
                <div className="border-t border-line px-6 py-5 space-y-5">
                    <div className="rounded-xl bg-hover p-4 text-xs leading-relaxed whitespace-pre-line"><FormattedText text={chain.narrative} /></div>

                    <div>
                        <h3 className="label mb-3">What happened</h3>
                        <ol className="ml-1.5 border-l-2 border-line space-y-4">
                            {chain.events.map((event) => (
                                <li key={event.event_id} className="relative pl-5">
                                    <span className={`absolute -left-[7px] top-1 w-3 h-3 rounded-full border-2 border-card ${event.risk_level === 'High' ? 'bg-danger-fill' : event.risk_level === 'Medium' ? 'bg-warn-fill' : 'bg-good-fill'}`} />
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                        <Link to={`/event/${event.event_id}`} className="text-xs font-semibold hover:underline">{dateTime(event.timestamp)}</Link>
                                        <RiskBadge level={event.risk_level} />
                                        <span className="text-xs font-mono text-faint">{score(event.anomaly_score)}</span>
                                    </div>
                                    {event.tags?.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5 mt-2">
                                            {event.tags.map((tag) => <span key={tag} className="rounded-md bg-field text-muted text-[11px] px-2 py-0.5">{tag.replace(/_/g, ' ')}</span>)}
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ol>
                    </div>

                    <dl className="grid grid-cols-3 gap-3 text-center">
                        {[
                            ['Events alone', score(chain.individual_risk_sum || 0, 2)],
                            ['As a chain', score(chain.chain_risk || 0, 2)],
                            ['Raised by', `${(chain.amplification_factor || 0).toFixed(1)}×`],
                        ].map(([label, value]) => (
                            <div key={label} className="rounded-xl bg-hover py-3 px-1">
                                <dd className="text-base font-bold text-strong">{value}</dd>
                                <dt className="text-[11px] text-faint">{label}</dt>
                            </div>
                        ))}
                    </dl>

                    {chain.matched_sequence?.length > 0 && (
                        <div>
                            <h3 className="label mb-2">Pattern</h3>
                            <p className="text-xs font-medium">{chain.matched_sequence.map((step) => step.replace(/_/g, ' ')).join(' → ')}</p>
                        </div>
                    )}
                </div>
            )}
        </article>
    );
};

export default ChainTimeline;
