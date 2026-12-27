import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Layout from '../components/Layout/Layout';
import SimpleExplanation from '../components/Common/SimpleExplanation';
import FormattedText from '../components/Common/FormattedText';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import Notice, { LoadError } from '../components/Common/Notice';
import RiskBadge from '../components/Common/RiskBadge';
import { useLoad } from '../hooks/useLoad';
import { getExplanation, getRiskEvents } from '../services/api';
import { dateTime, score, signed, userLabel } from '../utils/format';

// The hour is given to the model as two parts of a circle
const NAMES = { sin_hour: 'Time of day (a)', cos_hour: 'Time of day (b)' };
const featureName = (name) => NAMES[name] || name.replace(/_zscore$/, '').replace(/_/g, ' ').replace(/^./, (letter) => letter.toUpperCase());

/** The server's story: paragraphs, with numbered lines as a list. */
const Narrative = ({ text }) => (
    <div className="space-y-2 text-[13px] leading-relaxed">
        {text.split('\n').filter((line) => line.trim()).map((line, i) => {
            const item = line.match(/^(\d+)\.\s+(.+)$/);
            return item ? (
                <p key={i} className="flex gap-2.5">
                    <span className="w-5 h-5 mt-px shrink-0 rounded-full bg-danger-soft text-danger text-[10px] font-bold flex items-center justify-center">{item[1]}</span>
                    <span><FormattedText text={item[2]} /></span>
                </p>
            ) : <p key={i}><FormattedText text={line} /></p>;
        })}
    </div>
);

const EventDetail = ({ eventId }) => {
    const navigate = useNavigate();
    const { data, error, reload } = useLoad(async () => {
        const [explanation, matches] = await Promise.all([
            getExplanation(eventId), getRiskEvents({ risk_level: 'All', search: eventId, limit: 5 }),
        ]);
        return { explanation, event: matches.find((event) => event.event_id === eventId) };
    });

    const back = <button type="button" onClick={() => navigate(-1)} className="btn-secondary"><ArrowLeft size={14} />Back</button>;
    if (error?.response?.status === 404 || (data && !data.event)) {
        return <Layout title="Event not found"><Notice title="There is no such event" action="See all alerts" onAction={() => navigate('/alerts')}>{eventId}</Notice></Layout>;
    }
    if (error) return <Layout title="Event" actions={back}><LoadError error={error} onRetry={reload} /></Layout>;
    if (!data) return <Layout title="Event" actions={back}><LoadingSpinner size={36} className="h-96" /></Layout>;

    const { event, explanation } = data;
    // The model's scale runs backwards: a negative contribution makes the event look more unusual
    const features = [...explanation.explanation]
        .sort((a, b) => Math.abs(b.shap_contribution) - Math.abs(a.shap_contribution))
        .map((item) => ({ name: featureName(item.feature), value: item.value_at_risk, effect: -item.shap_contribution }));

    return (
        <Layout title={`Event - ${userLabel(event.user_id).toUpperCase()}`} actions={back}>
            <div className="space-y-5">
                <dl className="card px-6 py-5 grid grid-cols-2 lg:grid-cols-6 gap-5">
                    <div className="col-span-2"><dt className="label">Event ID</dt><dd className="font-mono text-xs mt-1.5 break-all">{event.event_id}</dd></div>
                    <div><dt className="label">User</dt><dd className="text-sm font-semibold mt-1"><Link to={`/user/${event.user_id}`} className="underline underline-offset-2">{userLabel(event.user_id)}</Link></dd></div>
                    <div><dt className="label">Time</dt><dd className="text-[13px] mt-1">{dateTime(event.timestamp)}</dd></div>
                    <div><dt className="label">Anomaly score</dt><dd className="text-sm font-bold mt-1 flex items-center gap-2">{score(event.anomaly_score)} <RiskBadge level={event.risk_level} /></dd></div>
                    <div><dt className="label">Ground truth</dt><dd className="mt-1"><RiskBadge level={event.anomaly_flag_truth === 1 ? 'Anomaly' : 'Normal'} /></dd></div>
                </dl>

                <SimpleExplanation key={event.event_id} eventId={event.event_id} />

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    {explanation.narrative && (
                        <section className="card px-6 py-5"><h2 className="text-[15px] font-semibold text-strong mb-3">What happened</h2><Narrative text={explanation.narrative} /></section>
                    )}
                    <section className="card px-6 py-5 min-w-0">
                        <h2 className="text-[15px] font-semibold text-strong">Why this score</h2>
                        <p className="text-xs text-faint mt-1 mb-3">Red bars made the event look more unusual. Green bars made it look more normal.</p>
                        <ResponsiveContainer width="100%" height={Math.min(features.length, 10) * 30 + 30}>
                            <BarChart data={features.slice(0, 10)} layout="vertical" margin={{ left: 10, right: 16 }}>
                                <CartesianGrid horizontal={false} stroke="var(--line)" />
                                <XAxis type="number" tick={{ fontSize: 10, fill: 'var(--faint)' }} tickLine={false} axisLine={false} />
                                <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 11, fill: 'var(--muted)' }} tickLine={false} axisLine={false} />
                                <ReferenceLine x={0} stroke="var(--selected)" />
                                <Tooltip cursor={{ fill: 'var(--hover)' }} contentStyle={{ background: 'var(--card)', border: '1px solid var(--card-line)', borderRadius: 10, fontSize: 12 }} formatter={(value) => [signed(value, 3), 'Effect']} />
                                <Bar dataKey="effect" barSize={14} radius={4} isAnimationActive={false}>
                                    {features.slice(0, 10).map((item) => <Cell key={item.name} fill={item.effect > 0 ? '#ff5557' : '#00b87b'} />)}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </section>
                </div>

                {explanation.mitigation_suggestions?.length > 0 && (
                    <section className="card px-6 py-5">
                        <h2 className="text-[15px] font-semibold text-strong mb-3">What to do</h2>
                        <ol className="space-y-2.5 text-[13px] leading-relaxed">
                            {explanation.mitigation_suggestions.map((text, i) => (
                                <li key={i} className="flex gap-2.5"><span className="w-5 h-5 mt-px shrink-0 rounded-full bg-info-soft text-info text-[10px] font-bold flex items-center justify-center">{i + 1}</span><span><FormattedText text={text} /></span></li>
                            ))}
                        </ol>
                    </section>
                )}

                <section className="card px-6 py-5">
                    <h2 className="text-[15px] font-semibold text-strong mb-2">All measurements</h2>
                    <div className="overflow-x-auto thin-scroll">
                        <table className="table">
                            <thead><tr>{['Measurement', 'Value', 'Effect on the score', ''].map((name) => <th key={name}>{name}</th>)}</tr></thead>
                            <tbody>
                                {features.map((item) => (
                                    <tr key={item.name}>
                                        <td>{item.name}</td><td className="font-mono">{score(item.value)}</td>
                                        <td className={`font-mono ${item.effect > 0 ? 'text-danger' : 'text-good'}`}>{signed(item.effect, 3)}</td>
                                        <td className="text-faint">{item.effect > 0 ? 'More unusual' : 'More normal'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </Layout>
    );
};

export default EventDetail;
