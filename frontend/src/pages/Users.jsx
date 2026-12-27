import { useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout/Layout';
import Icon from '../components/Common/Icon';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import Notice, { LoadError } from '../components/Common/Notice';
import RiskBadge from '../components/Common/RiskBadge';
import Select from '../components/Common/Select';
import avatar from '../assets/icons/avatar.png';
import { useLoad } from '../hooks/useLoad';
import { getAllUsers } from '../services/api';
import { number, score, userLabel } from '../utils/format';

const SORTS = {
    risk: { label: 'Highest risk', compare: (a, b) => b.baseline_score - a.baseline_score },
    confidence: { label: 'Confidence', compare: (a, b) => b.confidence - a.confidence },
    events: { label: 'Most activity', compare: (a, b) => b.event_count - a.event_count },
    id: { label: 'User ID', compare: (a, b) => a.user_id.localeCompare(b.user_id) },
};

const Users = () => {
    const { data: users, error, reload } = useLoad(getAllUsers);
    const [search, setSearch] = useState('');
    const [sort, setSort] = useState('risk');

    if (error) return <Layout title="Users"><LoadError error={error} onRetry={reload} /></Layout>;
    if (!users) return <Layout title="Users"><LoadingSpinner size={36} className="h-96" /></Layout>;

    const text = search.trim().toLowerCase();
    const shown = users
        .filter((user) => user.user_id.toLowerCase().includes(text) || userLabel(user.user_id).toLowerCase().includes(text))
        .sort(SORTS[sort].compare);

    return (
        <Layout title="Users">
            <div className="card px-5 py-4 mb-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                <label className="flex items-center gap-2 h-[35px] px-2 flex-1 basis-56 max-w-[442px] field-box !rounded-lg">
                    <Icon name="search-large" mono />
                    <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" aria-label="Search users" className="flex-1 min-w-0 bg-transparent text-[13px] placeholder:text-faint" />
                </label>
                <Select label="Sort by" options={Object.entries(SORTS).map(([key, item]) => ({ value: key, label: item.label }))} value={sort} onChange={setSort} />
                <p className="text-sm font-semibold ml-auto">{number(shown.length)} users <span className="text-faint">· {number(users.filter((user) => user.baseline_risk_level === 'High').length)} high risk</span></p>
            </div>

            {shown.length === 0 ? <Notice title="No user found">Try another user ID.</Notice> : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {shown.map((user) => (
                        <Link key={user.user_id} to={`/user/${user.user_id}`} className="card card-md p-[18px] hover:border-faint transition-colors">
                            <span className="flex items-center gap-3">
                                <span className="w-11 h-11 rounded-xl bg-[#e1e1e1] flex items-center justify-center shrink-0"><img src={avatar} alt="" className="w-7 h-7 object-contain" /></span>
                                <span className="flex-1 min-w-0">
                                    <span className="block text-[15px] font-bold">{userLabel(user.user_id)}</span>
                                    <span className="block text-[11px] text-faint">{number(user.event_count)} events</span>
                                </span>
                                <RiskBadge level={user.baseline_risk_level} />
                            </span>
                            <span className="flex justify-between border-t border-line mt-4 pt-3 text-[11px] text-faint">
                                <span>Baseline score <b className="block text-xs text-ink font-mono">{score(user.baseline_score)}</b></span>
                                <span className="text-right">Confidence <b className="block text-xs text-ink font-mono">{(user.confidence * 100).toFixed(0)}%</b></span>
                            </span>
                        </Link>
                    ))}
                </div>
            )}
        </Layout>
    );
};

export default Users;
