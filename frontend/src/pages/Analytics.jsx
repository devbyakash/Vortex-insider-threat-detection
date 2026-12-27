import { Link } from 'react-router-dom';
import Layout from '../components/Layout/Layout';
import Radar from '../components/Charts/Radar';
import Icon from '../components/Common/Icon';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import { LoadError } from '../components/Common/Notice';
import { useLoad } from '../hooks/useLoad';
import { getModelMetrics, getTrendingUsers, getUserTrajectory } from '../services/api';
import { number, score, signed } from '../utils/format';

const percent = (value, digits = 1) => `${(value * 100).toFixed(digits)}%`;

/** Works out the four outcomes from the model's saved precision and recall. */
const outcomes = (metrics) => {
    const threats = metrics.total_anomalies;
    const normal = metrics.total_events - threats;
    const tp = Math.round(metrics.recall_anomaly * threats);
    const fp = metrics.precision_anomaly ? Math.round(tp / metrics.precision_anomaly) - tp : 0;
    return { tp, fp, fn: threats - tp, tn: normal - fp, threats, normal, total: metrics.total_events };
};

const PILL = {
    Critical: 'bg-danger-soft text-danger',
    High: 'bg-warn-soft text-warn',
    Medium: 'bg-warn-soft text-warn',
};

const Rate = ({ label, value, color }) => (
    <div className="px-1 py-3">
        <dt className="text-[9px] font-semibold uppercase text-faint">{label}</dt>
        <dd className={`text-[21px] font-bold ${color}`}>{value}</dd>
    </div>
);

const Analytics = () => {
    const title = 'Analytics & Model Efficiency';
    const { data, error, reload } = useLoad(async () => {
        const [metrics, trending] = await Promise.all([getModelMetrics(), getTrendingUsers({ trend: 'all', limit: 5 })]);
        const weeks = await Promise.all(trending.map((user) => getUserTrajectory(user.user_id, 7)));
        return {
            metrics,
            users: trending.map((user, i) => ({
                ...user,
                high: weeks[i].trajectory.reduce((sum, item) => sum + item.high_risk_events, 0),
                average: weeks[i].escalation_details.recent_7d_avg,
            })),
        };
    });

    if (error) return <Layout title={title} titleClass="text-[21px]"><LoadError error={error} onRetry={reload} /></Layout>;
    if (!data) return <Layout title={title} titleClass="text-[21px]"><LoadingSpinner size={36} className="h-96" /></Layout>;

    const { metrics, users } = data;
    const { tp, fp, fn, tn, threats, normal, total } = outcomes(metrics);
    const rows = [
        { name: 'True Negative', text: 'Legitimate Activity', value: tn, color: 'bg-good-fill' },
        { name: 'False Positive', text: 'False Alarms', value: fp, color: 'bg-warn-fill' },
        { name: 'False Negative', text: 'Missed Threats', value: fn, color: 'bg-danger-fill' },
        { name: 'True Positive', text: 'Confirmed Threats', value: tp, color: 'bg-info-fill' },
    ];
    const breakdown = [
        { name: 'TP', value: tp, color: 'bg-info-fill' }, { name: 'TN', value: tn, color: 'bg-good-fill' },
        { name: 'FP', value: fp, color: 'bg-warn-fill' }, { name: 'FN', value: fn, color: 'bg-danger-fill' },
    ];

    return (
        <Layout title={title} titleClass="text-[21px]">
            <div className="grid grid-cols-1 xl:grid-cols-[654fr_421fr] gap-5">
                <section className="card card-md px-6 py-[18px] min-h-[298px] min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-[13px] font-semibold">Model Classification Performance</h2>
                        <span className="pill bg-field text-muted uppercase">Balanced acc: {percent((tp / threats + tn / normal) / 2)}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-6 mt-4">
                        <div className="flex justify-center">
                            <Radar items={[
                                { label: 'Precision', value: metrics.precision_anomaly }, { label: 'Recall', value: metrics.recall_anomaly },
                                { label: 'F1 Score', value: metrics.f1_anomaly }, { label: 'AUC', value: metrics.auc_roc },
                            ]} />
                        </div>
                        <dl className="divide-y divide-line">
                            {rows.map((row) => (
                                <div key={row.name} className="flex items-center gap-3 py-2.5">
                                    <span className={`w-[3px] h-[26px] rounded ${row.color}`} />
                                    <dt className="flex-1"><span className="block text-[9px] font-semibold uppercase text-faint">{row.name}</span><span className="text-xs font-medium">{row.text}</span></dt>
                                    <dd className="text-right"><span className="block text-[15px] font-bold text-strong">{number(row.value)}</span><span className="block text-[9px] uppercase text-faint">Events</span></dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </section>

                <section className="card card-md px-6 py-[18px]">
                    <h2 className="flex items-center gap-2 text-[13px] font-semibold"><Icon name="shield-check" />Detection Efficiency</h2>
                    <dl className="grid grid-cols-2 gap-x-6 mt-4 px-4 rounded-xl bg-hover [&>*:nth-child(-n+2)]:border-b [&>*]:border-line">
                        <Rate label="False Positive Rate" value={percent(fp / normal, 2)} color="text-warn" />
                        <Rate label="False Negative Rate" value={percent(fn / threats, 2)} color="text-danger" />
                        <Rate label="Specificity" value={percent(tn / normal)} color="text-good" />
                        <Rate label="Sensitivity" value={percent(tp / threats)} color="text-info" />
                    </dl>
                    <h3 className="text-[9px] font-semibold uppercase text-faint mt-5 mb-1.5">Prediction breakdown (100%)</h3>
                    <div aria-hidden="true" className="flex gap-px h-3 rounded overflow-hidden">
                        {breakdown.map((part) => <span key={part.name} className={part.color} style={{ flex: part.value }} />)}
                    </div>
                    <ul className="flex justify-between mt-2">
                        {breakdown.map((part) => (
                            <li key={part.name} className="text-[10px] font-medium"><span className={`inline-block w-1.5 h-1.5 rounded-sm mr-1.5 ${part.color}`} />{part.name}<span className="block text-faint">{percent(part.value / total, 2)}</span></li>
                        ))}
                    </ul>
                </section>
            </div>

            <section className="card card-md mt-5 px-4 sm:px-6 py-5">
                <h2 className="text-[13px] font-semibold">Trending High-Risk Users</h2>
                <p className="text-[11px] text-faint mt-1 mb-4">Users whose risk rose the most in the last 7 days</p>
                <div className="overflow-x-auto thin-scroll">
                    <table className="table">
                        <thead className="tinted">
                            <tr>{['Rank', 'User ID', 'Events (7d)', 'High Risk Events (7d)', 'Avg Score (7d)', 'Escalation'].map((name) => <th key={name}>{name}</th>)}<th className="!text-right">Action</th></tr>
                        </thead>
                        <tbody>
                            {users.map((user, i) => (
                                <tr key={user.user_id}>
                                    <td><span className={`pill !min-w-7 !px-2 ${i === 0 ? 'bg-warn-soft text-warn' : 'bg-field text-muted'}`}>{i + 1}</span></td>
                                    <td className="font-semibold">{user.user_id}</td>
                                    <td>{number(user.recent_event_count)}</td>
                                    <td>{number(user.high)}</td>
                                    <td className="font-mono">{score(user.average)}</td>
                                    <td>
                                        <span className="inline-flex items-center gap-2">
                                            {user.percent_change > 0 && <Icon name={user.escalation_severity === 'Critical' ? 'trend-up-red' : 'trend-up-amber'} />}
                                            <span className={`pill ${PILL[user.escalation_severity] || 'bg-field text-muted'}`}>{user.escalation_severity === 'None' ? 'Normal' : user.escalation_severity} ({signed(user.percent_change)}%)</span>
                                        </span>
                                    </td>
                                    <td className="text-right"><Link to={`/user/${user.user_id}`} className="inline-flex items-center gap-2 font-semibold text-danger hover:underline">Investigate <Icon name="arrow-up-right" /></Link></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </Layout>
    );
};

export default Analytics;
