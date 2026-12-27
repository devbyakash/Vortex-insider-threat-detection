import Info from '../Common/Info';
import { number } from '../../utils/format';

const STICKS = 40;

/** Share the sticks out by size. Any level that has events gets at least one stick. */
const share = (levels) => {
    const total = levels.reduce((sum, level) => sum + level.count, 0);
    if (!total) return [];
    const sizes = levels.map((level) => (level.count ? Math.max(1, Math.round((level.count / total) * STICKS)) : 0));
    const largest = sizes.indexOf(Math.max(...sizes));
    sizes[largest] += STICKS - sizes.reduce((sum, size) => sum + size, 0);
    return levels.flatMap((level, i) => Array(sizes[i]).fill(level.color));
};

const RiskMagnitude = ({ totals }) => {
    const levels = [
        { name: 'Medium', count: totals.medium, color: 'bg-[#e6f23f] dark:bg-[#d3de3c]' },
        { name: 'High', count: totals.high - totals.critical, color: 'bg-[#fc8a33]' },
        { name: 'Critical', count: totals.critical, color: 'bg-[#ff3434]' },
    ];
    const sticks = share(levels);
    return (
        <section className="card px-5 sm:px-[31px] py-5 sm:h-[117px]">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <h2 className="flex items-center gap-2 text-[21px] font-semibold leading-tight">
                    Risk Magnitude
                    <Info text="How the risky events of this period split. Critical means a high-risk event that is part of a critical attack chain." />
                </h2>
                <ul className="flex flex-wrap gap-x-3 gap-y-1">
                    {levels.map((level) => (
                        <li key={level.name} className="flex items-center gap-1.5 text-[10px] font-medium text-faint">
                            <span className={`w-2.5 h-2.5 rounded-[2px] ${level.color}`} />
                            {level.name} <span className="text-ink font-semibold">{number(level.count)}</span>
                        </li>
                    ))}
                </ul>
            </div>
            {sticks.length ? (
                <div aria-hidden="true" className="flex gap-[2px] sm:gap-[3px] mt-4">
                    {sticks.map((color, i) => <span key={i} className={`flex-1 max-w-[9px] sm:max-w-none h-6 rounded-md ${color}`} />)}
                </div>
            ) : <p className="text-xs text-faint mt-4">No risky events in this period.</p>}
        </section>
    );
};

export default RiskMagnitude;
