import { useState } from 'react';
import Layout from '../components/Layout/Layout';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import Notice, { LoadError } from '../components/Common/Notice';
import Segmented from '../components/Common/Segmented';
import ChainTimeline from '../components/UserProfile/ChainTimeline';
import { useLoad } from '../hooks/useLoad';
import { getChainPatterns, getChainStatistics } from '../services/api';
import { number } from '../utils/format';

const LEVELS = [
    { value: '', label: 'All' },
    { value: 'High', label: 'High and up' },
    { value: 'Critical', label: 'Critical' },
];
const LIMIT = 20;

const Chains = () => {
    const [level, setLevel] = useState('');
    const { data, error, loading, reload } = useLoad(async () => {
        const [chains, stats] = await Promise.all([
            getChainPatterns({ limit: LIMIT, ...(level && { min_severity: level }) }), getChainStatistics(),
        ]);
        return { chains, stats };
    }, level);

    if (error) return <Layout title="Attack Chain"><LoadError error={error} onRetry={reload} /></Layout>;
    if (!data) return <Layout title="Attack Chain"><LoadingSpinner size={36} className="h-96" /></Layout>;

    const { chains, stats } = data;
    const total = stats.critical_chains + (level === 'Critical' ? 0 : stats.high_chains) + (level ? 0 : stats.medium_chains);
    return (
        <Layout title="Attack Chain" actions={<Segmented label="Severity" options={LEVELS} value={level} onChange={setLevel} />}>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
                {[
                    ['Total Chains', number(stats.total_chains)], ['Critical Chains', number(stats.critical_chains), true],
                    ['Users in Chains', number(stats.users_with_chains)], ['Chains per User', stats.avg_chains_per_user.toFixed(1)],
                ].map(([label, value, danger]) => (
                    <section key={label} className="card card-md px-6 py-[18px]">
                        <h2 className="text-[11px] font-semibold">{label}</h2>
                        <p className={`text-[32px] leading-tight font-bold mt-1 ${danger ? 'text-danger' : ''}`}>{value}</p>
                    </section>
                ))}
            </div>
            {chains.length === 0 ? (
                <Notice title="No attack chains found">A chain is a set of risky events by one user that together look like a known attack.</Notice>
            ) : (
                <>
                    <div className={`grid grid-cols-1 lg:grid-cols-2 gap-5 transition-opacity ${loading ? 'opacity-50' : ''}`}>
                        {chains.map((chain) => <ChainTimeline key={chain.chain_id} chain={chain} showUser />)}
                    </div>
                    {total > chains.length && <p className="text-xs text-faint mt-4 sm:pl-3">Showing the {chains.length} riskiest of {number(total)}. Open a user to see their chains.</p>}
                </>
            )}
        </Layout>
    );
};

export default Chains;
