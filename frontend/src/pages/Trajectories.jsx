import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout/Layout';
import Icon from '../components/Common/Icon';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import { LoadError } from '../components/Common/Notice';
import { useLoad } from '../hooks/useLoad';
import { getTrajectoryStatistics, getTrendingUsers } from '../services/api';
import { number, score, signed } from '../utils/format';

const SEVERITY = {
    Critical: 'bg-danger-soft text-danger',
    High: 'bg-warn-soft text-warn',
    Medium: 'bg-warn-soft text-warn',
    Low: 'bg-good-soft text-good',
    None: 'bg-good-soft text-good',
};

const Stat = ({ icon, label, value, danger }) => (
    <section className="card card-md h-[106px] px-6 py-[18px]">
        <h2 className="flex items-center gap-2 text-[11px] font-semibold"><Icon name={icon} />{label}</h2>
        <p className={`text-[32px] leading-tight font-bold mt-1 ${danger ? 'text-danger' : ''}`}>{number(value)}</p>
    </section>
);

const Trajectories = () => {
    const navigate = useNavigate();
    const { data, error, reload } = useLoad(async () => {
        const [stats, users] = await Promise.all([getTrajectoryStatistics(), getTrendingUsers({ trend: 'all', limit: 1000 })]);
        return { stats, users };
    });

    if (error) return <Layout title="Risk Trajectories"><LoadError error={error} onRetry={reload} /></Layout>;
    if (!data) return <Layout title="Risk Trajectories"><LoadingSpinner size={36} className="h-96" /></Layout>;

    const { stats, users } = data;
    return (
        <Layout title="Risk Trajectories">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <Stat icon="users" label="Total Monitored Baselines" value={stats.total_users} />
                <Stat icon="trending-red" label="Escalating Identities" value={stats.escalating_count} />
                <Stat icon="shield-alert" label="Critical Rate Shifts" value={users.filter((user) => user.escalation_severity === 'Critical').length} danger />
            </div>

            <section className="card card-md mt-6 px-4 sm:px-6 py-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="text-base font-semibold">Velocity Leaderboard</h2>
                    <span className="pill bg-field text-muted !text-[9px] uppercase"><Icon name="sort-down" />Sorted by risk velocity</span>
                </div>
                <div className="overflow-x-auto thin-scroll">
                    <table className="table">
                        <thead className="tinted">
                            <tr>
                                {['Organizational Identity', 'Current Risk', 'Recent Activity', 'Velocity Shift', 'Severity'].map((name) => <th key={name}>{name}</th>)}
                                <th className="!text-right">Analysis</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((user) => {
                                const rising = user.percent_change > 0;
                                const strong = ['Critical', 'High'].includes(user.escalation_severity);
                                return (
                                    <tr key={user.user_id} className="clickable" onClick={() => navigate(`/user/${user.user_id}`)}>
                                        <td className="!text-[13px] font-semibold">{user.user_id}</td>
                                        <td className="!text-[13px] font-mono">{score(user.current_risk, 2)}</td>
                                        <td>{number(user.recent_event_count)} events (7d)</td>
                                        <td>
                                            <span className={`inline-flex items-center gap-1.5 font-semibold ${!rising ? 'text-good' : strong ? 'text-danger' : 'text-warn'}`}>
                                                {rising && <Icon name={strong ? 'trend-up-red' : 'trend-up-amber'} />}
                                                {signed(user.percent_change)}%
                                            </span>
                                        </td>
                                        <td><span className={`pill uppercase ${SEVERITY[user.escalation_severity]}`}>{user.escalation_severity === 'None' ? 'Normal' : user.escalation_severity}</span></td>
                                        <td className="!py-[7px] text-right">
                                            <Link to={`/user/${user.user_id}`} onClick={(event) => event.stopPropagation()} aria-label={`Open ${user.user_id}`} className="inline-flex w-7 h-[26px] rounded-md bg-field items-center justify-center hover:bg-control"><Icon name="arrow-right" className="dark:invert" /></Link>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <p className="text-[11px] text-faint mt-4">
                    Velocity is how much the average score changed from the week before. A user is only marked as escalating when the rise is clearly larger than their normal ups and downs.
                </p>
            </section>
        </Layout>
    );
};

export default Trajectories;
