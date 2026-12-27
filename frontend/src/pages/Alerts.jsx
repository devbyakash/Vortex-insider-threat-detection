import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, X } from 'lucide-react';
import Layout from '../components/Layout/Layout';
import Icon from '../components/Common/Icon';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import { LoadError } from '../components/Common/Notice';
import RiskBadge from '../components/Common/RiskBadge';
import Select from '../components/Common/Select';
import { useLoad } from '../hooks/useLoad';
import { getRiskCounts, getRiskPage } from '../services/api';
import { dateTime, day, number, score, userLabel } from '../utils/format';

const PAGE_SIZES = [50, 100, 200];
const COLUMNS = [
    { label: 'Event ID' },
    { label: 'User ID', field: 'user_id' },
    { label: 'Timestamp', field: 'timestamp' },
    { label: 'Risk Level', field: 'risk_level' },
    { label: 'Anomaly Score', field: 'anomaly_score' },
    { label: 'Ground Truth' },
];

const Tile = ({ label, value, color, active, note, ...props }) => (
    <button type="button" aria-pressed={active} title={note} className={`tile ${color} h-[105px] flex flex-col items-center justify-center hover:brightness-[0.97] ${active ? 'outline-2 outline-offset-2 outline-ink' : ''}`} {...props}>
        <span className="text-[13px] font-bold">{label}</span>
        <span className="text-[27px] leading-tight font-bold">{number(value)}</span>
    </button>
);

const LEVELS = [{ value: 'All', label: 'All Risks' }, ...['High', 'Medium', 'Low'].map((name) => ({ value: name, label: name }))];

const Alerts = () => {
    const navigate = useNavigate();
    // The filters live in the address, so Back returns to the same list
    const [params, setParams] = useSearchParams();
    const level = params.get('level') || 'All';
    const user = params.get('user') || '';
    const date = params.get('date') || '';
    const search = params.get('search') || '';
    const sort = params.get('sort') || 'anomaly_score';
    const order = params.get('order') || 'desc';
    const size = PAGE_SIZES.includes(Number(params.get('size'))) ? Number(params.get('size')) : 100;
    const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);

    const update = (changes) => setParams((previous) => {
        const next = new URLSearchParams(previous);
        next.delete('page');
        Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
        return next;
    }, { replace: true });

    const list = useLoad(() => getRiskPage({
        risk_level: level, sort_by: sort, sort_order: order, limit: size, offset: (page - 1) * size,
        ...(user && { user_id: user }), ...(date && { date }), ...(search && { search }),
    }), params.toString());
    const { data: counts } = useLoad(getRiskCounts);

    const total = list.data?.total ?? 0;
    const pages = Math.max(1, Math.ceil(total / size));
    const levels = counts?.by_risk_level || {};
    const sortBy = (field) => update({ sort: field, order: sort === field && order === 'desc' ? 'asc' : 'desc' });
    const pickLevel = (name) => update({ level: name === 'All' ? '' : name });

    return (
        <Layout title="Security Alerts">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <Tile label="Total Events" value={counts?.total_events} color="tile-blue" onClick={() => pickLevel('All')} />
                <Tile label="Critical Risk" value={counts?.critical_events} color="tile-red" note="High-risk events that are part of a critical attack chain. Opens the attack chains." onClick={() => navigate('/chains')} />
                <Tile label="High Risk" value={counts && (levels.High ?? 0)} color="tile-orange" active={level === 'High'} onClick={() => pickLevel('High')} />
                <Tile label="Medium Risk" value={counts && (levels.Medium ?? 0)} color="tile-yellow" active={level === 'Medium'} onClick={() => pickLevel('Medium')} />
                <Tile label="Low Risk" value={counts && (levels.Low ?? 0)} color="tile-green" active={level === 'Low'} onClick={() => pickLevel('Low')} />
            </div>

            <div className="card my-7 px-5 py-4 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Select label="Risk level" icon="filter" options={LEVELS} value={level} onChange={pickLevel} />
                <Select label="Events per page" options={PAGE_SIZES.map((n) => ({ value: n, label: `Show ${n}` }))} value={size} onChange={(n) => update({ size: String(n) })} />
                <SearchBox value={search} onSearch={(text) => update({ search: text })} />
                <p className="text-sm font-semibold ml-auto" aria-live="polite">
                    {total ? <>Showing {number((page - 1) * size + 1)}–{number(Math.min(page * size, total))} <span className="text-faint">of</span> {number(total)}</> : list.loading ? 'Loading…' : 'No events'}
                </p>
                {(user || date) && (
                    <p className="basis-full flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-faint">Only showing:</span>
                        {user && <button type="button" onClick={() => update({ user: '' })} className="btn-secondary !py-1">{userLabel(user)} <X size={12} aria-label="Remove" /></button>}
                        {date && <button type="button" onClick={() => update({ date: '' })} className="btn-secondary !py-1">{day(date, { day: 'numeric', month: 'long', year: 'numeric' })} <X size={12} aria-label="Remove" /></button>}
                    </p>
                )}
            </div>

            {list.error ? <LoadError error={list.error} onRetry={list.reload} /> : !list.data ? <LoadingSpinner size={36} className="h-72" /> : (
                <section className="card px-3 sm:px-10 pt-7 pb-5">
                    <div className="overflow-x-auto thin-scroll">
                        <table className={`table transition-opacity ${list.loading ? 'opacity-50' : ''}`}>
                            <thead>
                                <tr>
                                    {COLUMNS.map(({ label, field }) => (
                                        <th key={label} aria-sort={field && sort === field ? (order === 'desc' ? 'descending' : 'ascending') : undefined} className="!text-sm !text-ink">
                                            {field ? (
                                                <button type="button" onClick={() => sortBy(field)} className="inline-flex items-center gap-1.5">
                                                    {label}
                                                    {sort !== field ? <Icon name="sort" /> : order === 'desc' ? <ArrowDown size={12} /> : <ArrowUp size={12} />}
                                                </button>
                                            ) : label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {list.data.events.map((event) => (
                                    <tr key={event.event_id} className="clickable font-mono font-medium text-muted" onClick={() => navigate(`/event/${event.event_id}`)}>
                                        <td><Link to={`/event/${event.event_id}`} onClick={(e) => e.stopPropagation()} className="hover:underline">{event.event_id}</Link></td>
                                        <td><Link to={`/user/${event.user_id}`} onClick={(e) => e.stopPropagation()} className="hover:underline">{event.user_id}</Link></td>
                                        <td>{dateTime(event.timestamp)}</td>
                                        <td className="font-sans"><RiskBadge level={event.risk_level} /></td>
                                        <td>{score(event.anomaly_score)}</td>
                                        <td className="font-sans"><RiskBadge level={event.anomaly_flag_truth === 1 ? 'Anomaly' : 'Normal'} /></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {total === 0 && <p className="text-center text-sm text-faint py-12">No events match these filters.</p>}
                    {pages > 1 && (
                        <nav aria-label="Pages" className="flex items-center justify-center gap-3 pt-5">
                            <button type="button" aria-label="Previous page" disabled={page <= 1 || list.loading} onClick={() => update({ page: String(page - 1) })} className="btn-secondary !px-2"><ChevronLeft size={16} /></button>
                            <span className="text-xs font-semibold">Page {number(page)} of {number(pages)}</span>
                            <button type="button" aria-label="Next page" disabled={page >= pages || list.loading} onClick={() => update({ page: String(page + 1) })} className="btn-secondary !px-2"><ChevronRight size={16} /></button>
                        </nav>
                    )}
                </section>
            )}
        </Layout>
    );
};

/** Searches all events a moment after typing stops. */
const SearchBox = ({ value, onSearch }) => {
    const [text, setText] = useState(value);
    const [known, setKnown] = useState(value);
    if (value !== known) {
        // The search changed somewhere else, such as the menu's search box
        setKnown(value);
        if (value !== text.trim()) setText(value);
    }
    useEffect(() => {
        if (text.trim() === value) return undefined;
        const timer = setTimeout(() => onSearch(text.trim()), 400);
        return () => clearTimeout(timer);
    }, [text, value, onSearch]);
    return (
        <label className="flex items-center gap-2 h-[35px] px-2 flex-1 basis-56 max-w-[442px] field-box !rounded-lg">
            <Icon name="search-large" mono />
            <input type="search" value={text} onChange={(event) => setText(event.target.value)} placeholder="Search" aria-label="Search by event or user ID" className="flex-1 min-w-0 bg-transparent text-[13px] placeholder:text-faint" />
        </label>
    );
};

export default Alerts;
