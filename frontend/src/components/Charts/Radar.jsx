const CX = 105;
const CY = 90;
const RX = 94;
const RY = 70;
const DIRECTIONS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const LABELS = [
    { x: CX, y: 10, anchor: 'middle' }, { x: CX + RX + 6, y: CY + 3, anchor: 'start' },
    { x: CX, y: CY + RY + 18, anchor: 'middle' }, { x: CX - RX - 6, y: CY + 3, anchor: 'end' },
];
const shape = (values) => DIRECTIONS.map(([x, y], i) => `${CX + x * RX * values[i]},${CY + y * RY * values[i]}`).join(' ');

/** Four scores from 0 to 1, in the order top, right, bottom, left. */
const Radar = ({ items }) => (
    <svg viewBox="-50 -4 315 188" className="w-full max-w-[290px]" role="img" aria-label={items.map((item) => `${item.label} ${(item.value * 100).toFixed(1)}%`).join(', ')}>
        {[0.25, 0.5, 0.75, 1].map((size) => <polygon key={size} points={shape([size, size, size, size])} fill="none" stroke="var(--control-line)" strokeDasharray="2 2" />)}
        <path d={`M${CX - RX} ${CY}H${CX + RX}M${CX} ${CY - RY}V${CY + RY}`} stroke="var(--control-line)" />
        <polygon points={shape(items.map((item) => item.value))} fill="#5b7ce8" fillOpacity="0.2" stroke="#5b7ce8" strokeWidth="1.5" strokeLinejoin="round" />
        {items.map((item, i) => (
            <text key={item.label} x={LABELS[i].x} y={LABELS[i].y} textAnchor={LABELS[i].anchor} fontSize="10" fill="var(--faint)">
                {item.label}
                {i % 2 ? <tspan x={LABELS[i].x} dy="12" fontWeight="700" fill="var(--ink)">{(item.value * 100).toFixed(1)}%</tspan>
                    : <tspan dx="4" fontWeight="700" fill="var(--ink)">{(item.value * 100).toFixed(1)}%</tspan>}
            </text>
        ))}
    </svg>
);

export default Radar;
