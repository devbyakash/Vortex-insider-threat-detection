import { Link } from 'react-router-dom';
import Tip from '../Charts/Tip';
import { day, number } from '../../utils/format';

const label = (item, options) => `${day(item.date, options)}: ${number(item.high)} high-risk of ${number(item.events)} events`;

/** High-risk events per day: bars for the last week, squares for the last 40 days. */
const RiskTrend = ({ daily }) => {
    const week = daily.slice(-7);
    const peak = Math.max(...week.map((item) => item.high), 1);
    const peakDate = week.find((item) => item.high === peak)?.date;
    // The busiest tenth of the days stands out
    const sorted = daily.map((item) => item.high).sort((a, b) => b - a);
    const limit = Math.max(sorted[Math.floor(sorted.length / 10)] ?? 1, 1);

    return (
        <section className="card px-5 sm:px-9 py-7 sm:min-h-[319px] flex flex-col">
            <h2 className="text-[21px] font-semibold leading-tight">Risk Trend (Last 7 Days)</h2>
            <div className="flex flex-wrap gap-x-7 gap-y-6 justify-between mt-6 sm:flex-1 sm:flex-nowrap xl:min-h-[211px] xl:[container-type:size]">
                <ul className="flex gap-1.5 sm:gap-[11px] flex-1 min-w-[250px]">
                    {week.map((item) => (
                        <li key={item.date} className="flex-1 max-w-[42px] h-[211px] sm:h-auto">
                            <Link to={`/alerts?date=${item.date}`} aria-label={label(item, { weekday: 'long', day: 'numeric', month: 'long' })} className="relative group/tip flex flex-col h-full">
                                <span className="flex items-end flex-1 rounded-lg bg-column overflow-hidden">
                                    <span
                                        className={`w-full rounded-lg ${item.date === peakDate ? 'bg-[#ff363a] opacity-90' : 'bg-[#ff363a] opacity-30 dark:opacity-45'}`}
                                        style={{ height: `${(item.high / peak) * 78}%` }}
                                    />
                                </span>
                                <span className={`block text-center text-[10px] font-semibold mt-2 ${item.date === peakDate ? 'text-ink' : 'text-faint'}`}>
                                    {day(item.date, { weekday: 'short' })}
                                </span>
                                <Tip>{number(item.high)} high-risk</Tip>
                            </Link>
                        </li>
                    ))}
                </ul>
                <div className="flex flex-col">
                    <ul className="flex-1 min-h-[186px] aspect-[5/8] xl:aspect-auto xl:w-[clamp(116px,calc((100cqh-25px)*0.625),200px)] grid grid-cols-5 grid-rows-8 gap-[3px]">
                        {daily.map((item) => (
                            <li key={item.date}>
                                <Link to={`/alerts?date=${item.date}`} aria-label={label(item)} className="relative group/tip block h-full">
                                    <span className={`block h-full rounded-[5px] ${item.high >= limit ? 'bg-[#fe4549] opacity-75' : 'bg-[#ffaeb0] opacity-60 dark:opacity-30'}`} />
                                    <Tip>{day(item.date)}: {number(item.high)}</Tip>
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <p className="text-center text-[10px] font-semibold text-faint mt-2">Last {daily.length} days</p>
                </div>
            </div>
        </section>
    );
};

export default RiskTrend;
