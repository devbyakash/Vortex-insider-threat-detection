import { useState } from 'react';
import Layout from '../components/Layout/Layout';
import Info from '../components/Common/Info';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import { LoadError } from '../components/Common/Notice';
import Segmented from '../components/Common/Segmented';
import StatsCard, { Change } from '../components/Dashboard/StatsCard';
import RiskTrend from '../components/Dashboard/RiskTrend';
import RiskMagnitude from '../components/Dashboard/RiskMagnitude';
import GlobalAlertFeed from '../components/Dashboard/GlobalAlertFeed';
import { useLoad } from '../hooks/useLoad';
import { getOverview, getTrajectoryStatistics, getTrendingUsers } from '../services/api';
import { day, number } from '../utils/format';

const PERIODS = [
    { value: 1, label: 'Day', before: 'vs previous day' },
    { value: 7, label: 'Week', before: 'vs last week' },
    { value: 30, label: 'Month', before: 'vs last month' },
];

const percentChange = (now, before) => (before ? ((now - before) / before) * 100 : null);

const Dashboard = () => {
    const [days, setDays] = useState(7);
    const { data, error, loading, reload } = useLoad(async () => {
        const [overview, trajectories, users] = await Promise.all([
            getOverview(days, 40),
            getTrajectoryStatistics(),
            getTrendingUsers({ trend: 'all', limit: 30 }),
        ]);
        return { overview, trajectories, users };
    }, days);

    const switcher = <Segmented label="Period" options={PERIODS} value={days} onChange={setDays} />;

    if (error) return <Layout title="Dashboard" actions={switcher}><LoadError error={error} onRetry={reload} /></Layout>;
    if (!data) return <Layout title="Dashboard" actions={switcher}><LoadingSpinner size={36} className="h-96" /></Layout>;

    const { overview, trajectories, users } = data;
    const { current, previous } = overview;
    const before = PERIODS.find((period) => period.value === overview.period_days).before;
    const dates = overview.start === overview.end
        ? day(overview.end, { day: 'numeric', month: 'long', year: 'numeric' })
        : `${day(overview.start)} – ${day(overview.end, { day: 'numeric', month: 'short', year: 'numeric' })}`;

    return (
        <Layout title="Dashboard" actions={<div className="flex items-center gap-3"><span className="text-[11px] font-medium text-faint">{dates}</span>{switcher}</div>} fill>
            <div className={`xl:flex-1 xl:grid-rows-[auto_1fr] grid grid-cols-1 xl:grid-cols-2 gap-5 xl:gap-x-6 xl:gap-y-[26px] transition-opacity ${loading ? 'opacity-60' : ''}`}>
                <section className="card px-6 py-7 xl:h-[238px]">
                    <h2 className="flex items-center gap-2 text-[21px] font-semibold leading-tight">
                        Overall Behavioral Integrity
                        <Info align="right" text="Share of this period's events that the model scored as low risk." />
                    </h2>
                    <p className="flex flex-wrap items-baseline gap-x-2.5 mt-4">
                        <span className="text-[50px] sm:text-[62px] leading-tight font-bold">{current.integrity == null ? '–' : `${current.integrity.toFixed(1)}%`}</span>
                        <Change large value={previous.integrity == null || current.integrity == null ? null : current.integrity - previous.integrity} unit=" points" />
                        <span className="text-base font-medium text-faint">{before}</span>
                    </p>
                    <div role="img" aria-label={`${current.integrity ?? 0}% low risk`} className="h-[21px] mt-5 rounded-[33px] bg-track overflow-hidden">
                        <div className="h-full rounded-[33px] bg-[#1fd96c] transition-[width] duration-500 ease-out" style={{ width: `${current.integrity ?? 0}%` }} />
                    </div>
                </section>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <StatsCard title="Total Events Processed" value={number(current.events)} info="All activity events logged in this period.">
                        <Change value={percentChange(current.events, previous.events)} />
                    </StatsCard>
                    <StatsCard title="Active Identities" value={number(current.active_users)} info="Users with at least one event in this period." infoAlign="right">
                        <Change value={percentChange(current.active_users, previous.active_users)} />
                    </StatsCard>
                    <StatsCard title="High-risk Anomalies" value={number(current.high)} info="Events in the top 5% of anomaly scores.">
                        <Change value={percentChange(current.high, previous.high)} riseIsBad />
                    </StatsCard>
                    <StatsCard title="Escalating Risk Vectors" value={number(trajectories.escalating_count)} info="Users whose risk in the last 7 days is clearly above their own week before." infoAlign="right">
                        <span className="text-[11px] font-semibold text-faint">of {number(trajectories.total_users)} users</span>
                    </StatsCard>
                </div>

                <RiskTrend daily={overview.daily} />

                <div className="flex flex-col gap-5 xl:gap-6 min-w-0">
                    <RiskMagnitude totals={current} />
                    <GlobalAlertFeed users={users} />
                </div>
            </div>
        </Layout>
    );
};

export default Dashboard;
