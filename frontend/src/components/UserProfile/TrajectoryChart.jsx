import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import LoadingSpinner from '../Common/LoadingSpinner';
import Segmented from '../Common/Segmented';
import { useLoad } from '../../hooks/useLoad';
import { getRiskEvents, getUserTrajectory } from '../../services/api';
import { day, score } from '../../utils/format';

const PERIODS = [
    { value: 1, label: 'Day' },
    { value: 7, label: 'Week' },
    { value: 30, label: 'Month' },
    { value: 90, label: '90 Days' },
];

const Dot = ({ cx, cy, payload, onOpen }) => {
    if (cx == null || cy == null) return null;
    const risky = payload.high > 0;
    return (
        <circle
            cx={cx} cy={cy} r={risky ? 4 : 8}
            fill={risky ? '#ff5557' : 'transparent'}
            style={{ cursor: 'pointer' }}
            onClick={() => onOpen(payload)}
        />
    );
};

const Details = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const point = payload[0].payload;
    return (
        <div className="rounded-lg bg-strong text-card text-[11px] font-medium px-3 py-2 leading-relaxed">
            <b>{point.title}</b><br />
            {point.eventId ? 'Score' : 'Average score'}: {score(point.value)}<br />
            {point.eventId ? `${point.level} risk` : `${point.high} high-risk of ${point.events} events`}
        </div>
    );
};

/** Evenly spaced round steps that cover all values. */
const scale = (values) => {
    const low = Math.min(...values);
    const high = Math.max(...values);
    const step = [0.02, 0.05, 0.1].find((size) => (high - low) / size <= 5) || 0.2;
    const first = Math.floor(low / step);
    return Array.from({ length: Math.ceil(high / step) - first + 1 }, (_, i) => (first + i) * step);
};

/** Average risk per day, or every event of the user's latest day. */
const TrajectoryChart = ({ userId, orgAverage, lastDate }) => {
    const navigate = useNavigate();
    const [days, setDays] = useState(30);
    const { data: points, error, loading } = useLoad(async () => {
        if (days === 1) {
            const events = await getRiskEvents({ user_id: userId, date: lastDate, sort_by: 'timestamp', sort_order: 'asc' });
            return events.map((event) => ({
                key: event.event_id, eventId: event.event_id, value: event.anomaly_score, level: event.risk_level,
                high: event.risk_level === 'High' ? 1 : 0, tick: event.timestamp.slice(11, 16), title: event.timestamp.slice(0, 16),
            }));
        }
        const { trajectory } = await getUserTrajectory(userId, days);
        return trajectory.map((item) => ({
            key: item.date, date: item.date, value: item.avg_risk, high: item.high_risk_events, events: item.events,
            tick: day(item.date, days === 7 ? { weekday: 'short' } : undefined),
            title: day(item.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
        }));
    }, days);

    const ticks = Object.fromEntries((points || []).map((point) => [point.key, point.tick]));
    const steps = scale([orgAverage, ...(points || []).map((point) => point.value)]);
    const open = (point) => navigate(point.eventId ? `/event/${point.eventId}` : `/alerts?user=${userId}&date=${point.date}`);

    return (
        <section className="card px-4 sm:px-8 py-6 min-h-[287px] min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[11px] font-bold tracking-[1px] text-strong uppercase">Risk Trajectory</h2>
                <Segmented label="Chart period" options={PERIODS} value={days} onChange={setDays} />
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 my-2 text-[10px] font-medium text-muted">
                <li className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dotted border-info-fill" />Organizational Base Level</li>
                <li className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-danger-fill" />{days === 1 ? 'Each Event' : 'Daily Threat'}</li>
                <li className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-danger-fill" />High-risk events</li>
            </ul>
            <div className={`h-[190px] transition-opacity ${loading ? 'opacity-50' : ''}`}>
                {error ? <p className="text-xs text-faint pt-16 text-center">The chart could not be loaded.</p> : !points ? <LoadingSpinner className="h-full" /> : (
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={points} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                            <CartesianGrid vertical={false} stroke="var(--line)" />
                            <XAxis dataKey="key" tickFormatter={(key) => ticks[key]} tick={{ fontSize: 10, fill: 'var(--faint)' }} tickLine={false} axisLine={false} minTickGap={14} />
                            <YAxis tickFormatter={(value) => score(value, 2)} tick={{ fontSize: 10, fill: 'var(--faint)' }} tickLine={false} axisLine={false}
                                ticks={steps} domain={[steps[0], steps[steps.length - 1]]} width={52} />
                            <Tooltip content={<Details />} cursor={{ stroke: 'var(--selected)' }} />
                            <ReferenceLine y={orgAverage} stroke="#5b7ce8" strokeWidth={2} strokeDasharray="2 3" />
                            <Line dataKey="value" stroke="#ff5557" strokeWidth={1.5} dot={(props) => <Dot {...props} key={props.payload.key} onOpen={open} />} activeDot={{ r: 5, fill: '#ff5557', cursor: 'pointer', onClick: (_, item) => open(item.payload) }} isAnimationActive={false} />
                        </LineChart>
                    </ResponsiveContainer>
                )}
            </div>
        </section>
    );
};

export default TrajectoryChart;
