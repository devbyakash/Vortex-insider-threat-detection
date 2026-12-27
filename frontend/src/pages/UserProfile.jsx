import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout/Layout';
import Icon from '../components/Common/Icon';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import Notice, { LoadError } from '../components/Common/Notice';
import RiskBadge from '../components/Common/RiskBadge';
import BehavioralDNA from '../components/UserProfile/BehavioralDNA';
import ChainTimeline from '../components/UserProfile/ChainTimeline';
import ImpactTracker from '../components/UserProfile/ImpactTracker';
import TrajectoryChart from '../components/UserProfile/TrajectoryChart';
import avatar from '../assets/icons/avatar.png';
import { useLoad } from '../hooks/useLoad';
import {
    getSimulationStatus, getUserBaseline, getUserBehavior, getUserChainsList, getUserEscalation, getUserRisks,
} from '../services/api';
import { dateTime, day, number, score, signed, userLabel } from '../utils/format';

const Metric = ({ icon, title, children }) => (
    <section className="card !rounded-2xl p-5 min-h-[164px] flex flex-col">
        <h2 className="flex items-center gap-2 text-[10px] font-extrabold tracking-[1px] uppercase text-muted"><Icon name={icon} />{title}</h2>
        {children}
    </section>
);

const Row = ({ label, children, className = '' }) => (
    <p className={`mt-auto pt-2 flex items-center justify-between gap-2 text-[10px] font-bold ${className}`}>
        <span className="uppercase text-muted">{label}</span>
        <span className="text-xs">{children}</span>
    </p>
);

const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

const TREND = {
    escalating: { name: 'Escalating', color: 'text-danger' },
    stable: { name: 'Stable', color: 'text-good' },
    declining: { name: 'Declining', color: 'text-good' },
};

const UserProfile = ({ userId }) => {
    const navigate = useNavigate();
    const { data, error, reload } = useLoad(async () => {
        const [baseline, behavior, escalation, risks, status, chains] = await Promise.all([
            getUserBaseline(userId), getUserBehavior(userId), getUserEscalation(userId),
            getUserRisks(userId), getSimulationStatus(userId), getUserChainsList(userId),
        ]);
        return { baseline, behavior, escalation, risks, status, chains };
    });

    const title = `Behavioral Profile - ${userLabel(userId).toUpperCase()}`;
    if (error?.response?.status === 404) {
        return (
            <Layout title="User not found">
                <Notice title={`There is no user called ${userId}`} action="See all users" onAction={() => navigate('/users')}>Check the ID and try again.</Notice>
            </Layout>
        );
    }
    if (error) return <Layout title={title}><LoadError error={error} onRetry={reload} /></Layout>;
    if (!data) return <Layout title={title}><LoadingSpinner size={36} className="h-96" /></Layout>;

    const { baseline, behavior, escalation, risks, status, chains } = data;
    const { sigma } = behavior;
    const position = sigma >= 2 ? { text: '↑ High Risk', color: 'text-danger' }
        : sigma >= 1 ? { text: '↑ Above most users', color: 'text-warn' }
            : { text: sigma <= -1 ? '↓ Below most users' : 'Close to the average user', color: 'text-good' };
    const trend = escalation.is_escalating ? TREND.escalating : TREND[escalation.trend] || TREND.stable;
    const change = escalation.escalation_details?.percent_change ?? 0;
    const active = escalation.escalation_details?.recent_event_count > 0;
    const newest = [...chains].sort((a, b) => b.start_time.localeCompare(a.start_time));
    const lastDate = risks.recent_events[0]?.timestamp.slice(0, 10);

    return (
        <Layout title={title}>
            <div className="space-y-6">
                {newest.length > 0 && (
                    <section className="card flex flex-wrap items-center gap-4 p-[7px] pr-3.5">
                        <span className="w-[70px] h-[70px] rounded-[21px] bg-danger-fill flex items-center justify-center"><Icon name="alert-chain" /></span>
                        <div className="flex-1 basis-52">
                            <h2 className="text-[16.4px] font-bold">Attack Chain Detected</h2>
                            <p className="text-[11px] font-medium text-muted mt-1">
                                {newest.length === 1 ? '1 chain' : `${newest.length} chains`} found. Latest: {newest[0].pattern_name}, {day(newest[0].start_time.slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' })}.
                            </p>
                        </div>
                        <button type="button" onClick={() => scrollTo('chains')} className="btn-primary !bg-danger-fill hover:!bg-[#e8484a] !text-[16.4px] h-12 w-full sm:w-auto">Analyze Chain</button>
                    </section>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[366fr_227fr_227fr_227fr] gap-4">
                    <section className="card px-[18px] py-4 min-h-[164px] flex flex-col">
                        <div className="flex items-center gap-3">
                            <span className="w-[60px] h-[60px] rounded-xl bg-[#e1e1e1] flex items-center justify-center overflow-hidden shrink-0"><img src={avatar} alt="" className="w-9 h-9 object-contain" /></span>
                            <div className="flex-1 min-w-0">
                                <p className="text-lg font-bold">{userLabel(userId)}</p>
                                <p className="text-[11px] font-medium text-faint">{(baseline.data_quality.confidence * 100).toFixed(0)}% baseline confidence</p>
                            </div>
                            <div className="self-start flex items-center gap-1.5">
                                <span className={`pill !min-w-0 !text-[9px] ${active ? 'bg-[#b4ffb3] text-[#0b6b1c] dark:bg-good-soft dark:text-good' : 'bg-control text-muted'}`}>{active ? 'Active' : 'Inactive'}</span>
                                <details className="relative" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}>
                                    <summary aria-label="More" className="list-none cursor-pointer w-5 h-[18px] rounded-md bg-control flex items-center justify-center"><Icon name="more" /></summary>
                                    <div className="absolute right-0 top-full mt-1 z-20 w-44 card !rounded-xl shadow-xl p-1 text-xs font-medium">
                                        <Link to={`/alerts?user=${userId}`} className="block rounded-lg px-3 py-2 hover:bg-hover">All events of this user</Link>
                                        <button type="button" onClick={() => scrollTo('impact')} className="block w-full text-left rounded-lg px-3 py-2 hover:bg-hover">Test attack impact</button>
                                    </div>
                                </details>
                            </div>
                        </div>
                        <p className="mt-auto pt-4 border-t border-line flex items-center justify-between text-[13px] font-semibold">
                            Risk Level <RiskBadge level={baseline.baseline_risk_level} />
                        </p>
                    </section>

                    <Metric icon="metric-risk" title="Risk vs organisation">
                        <p className={`text-[28px] leading-tight font-bold mt-2 ${position.color}`}>{signed(sigma, 2)}σ</p>
                        <p className={`text-[10px] font-semibold ${position.color}`}>{position.text}</p>
                        <p className="text-[10px] text-faint mt-2">User avg: <b className="text-ink">{score(behavior.average_score)}</b> · Org avg: <b className="text-ink">{score(behavior.org_average_score)}</b></p>
                        <Row label="Above org P95"><span className="text-warn">{((risks.high_risk_events / risks.total_events) * 100).toFixed(1)}%</span></Row>
                    </Metric>

                    <Metric icon="metric-shield" title="Dynamic escalation">
                        <p className={`text-[28px] leading-tight font-bold mt-2 ${trend.color}`}>{trend.name}</p>
                        <p className="text-[10px] leading-snug text-faint mt-2">Risk of the last 7 days, compared with this user&apos;s 7 days before.</p>
                        <Row label="Vs prior week"><span className={trend.color}>{signed(change)}%</span></Row>
                    </Metric>

                    <Metric icon="metric-clock" title="Activity stats">
                        <div className="flex items-end justify-between gap-2 mt-4">
                            <p><span className="block text-[28px] leading-tight font-bold text-strong">{number(risks.total_events)}</span><span className="text-[9px] font-bold uppercase text-faint">Total events</span></p>
                            <p className="text-right"><span className="block text-lg leading-tight font-bold text-danger">{number(risks.high_risk_events)}</span><span className="text-[9px] font-bold uppercase text-faint">High risk</span></p>
                        </div>
                        <Row label="Threat chains"><span className="text-warn">{number(chains.length)}</span></Row>
                    </Metric>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-[606fr_470fr] gap-5">
                    <TrajectoryChart userId={userId} orgAverage={behavior.org_average_score} lastDate={lastDate} />
                    <BehavioralDNA habits={behavior.habits} />
                </div>

                {newest.length > 0 && (
                    <section id="chains">
                        <h2 className="text-[21px] font-semibold mb-4 sm:pl-3">Attack chains</h2>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                            {newest.slice(0, 4).map((chain) => <ChainTimeline key={chain.chain_id} chain={chain} />)}
                        </div>
                        {newest.length > 4 && <p className="text-xs text-faint mt-3 sm:pl-3">Showing the 4 newest of {newest.length}.</p>}
                    </section>
                )}

                <section className="card px-6 py-5">
                    <div className="flex items-center justify-between mb-2">
                        <h2 className="text-[15px] font-semibold text-strong">Latest activity</h2>
                        <Link to={`/alerts?user=${userId}`} className="text-xs font-semibold hover:underline">See all</Link>
                    </div>
                    <div className="overflow-x-auto thin-scroll">
                        <table className="table">
                            <thead><tr>{['Event', 'Time', 'Risk Level', 'Anomaly Score'].map((name) => <th key={name}>{name}</th>)}</tr></thead>
                            <tbody>
                                {risks.recent_events.map((event) => (
                                    <tr key={event.event_id} className="clickable" onClick={() => navigate(`/event/${event.event_id}`)}>
                                        <td className="font-mono"><Link to={`/event/${event.event_id}`} onClick={(e) => e.stopPropagation()} className="hover:underline">{event.event_id}</Link></td>
                                        <td>{dateTime(event.timestamp)}</td>
                                        <td><RiskBadge level={event.risk_level} /></td>
                                        <td className="font-mono">{score(event.anomaly_score)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                <ImpactTracker userId={userId} status={status} />
            </div>
        </Layout>
    );
};

export default UserProfile;
