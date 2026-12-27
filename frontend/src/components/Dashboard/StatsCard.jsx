import Icon from '../Common/Icon';
import Info from '../Common/Info';
import { signed } from '../../utils/format';

/** Arrow and size of a change. Rising is bad for risk counts, so the colour can be flipped. */
export const Change = ({ value, unit = '%', digits = 1, riseIsBad = false, large = false }) => {
    if (value == null) return null;
    const flat = Math.abs(value) < 0.5 / 10 ** digits;
    const good = value > 0 !== riseIsBad;
    const icon = good ? 'arrow-up-green' : 'arrow-down';
    // The green arrow file points down as drawn, the red one too
    const turn = value > 0 ? 'rotate-180' : '';
    return (
        <span className={`inline-flex items-center gap-0.5 font-bold ${large ? 'text-sm' : 'text-[11px]'} ${flat ? 'text-faint' : good ? 'text-good' : 'text-danger'}`}>
            {!flat && <Icon name={icon} className={turn} />}
            {signed(flat ? 0 : value, flat ? 0 : digits)}{unit}
        </span>
    );
};

const StatsCard = ({ title, info, infoAlign, value, children }) => (
    <section className="card h-[109px] px-6 flex flex-col justify-center">
        <h2 className="flex items-center gap-2 text-[13px] font-bold">{title}<Info text={info} align={infoAlign} /></h2>
        <p className="flex items-baseline flex-wrap gap-x-2 mt-1">
            <span className="text-[31px] leading-tight font-bold">{value}</span>
            {children}
        </p>
    </section>
);

export default StatsCard;
