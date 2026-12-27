const STYLES = {
    critical: 'bg-danger-fill text-white',
    high: 'bg-[#ffcdce] text-[#a80206] dark:bg-[#54272a] dark:text-[#ffa3a5]',
    medium: 'bg-[#ffd3a3] text-[#8f3c00] dark:bg-[#4d3820] dark:text-[#ffc27f]',
    low: 'bg-[#a5efc2] text-[#00602a] dark:bg-[#1c4030] dark:text-[#6fe3a6]',
    normal: 'bg-[#c4fdcd] text-[#08702f] dark:bg-[#1c4030] dark:text-[#6fe3a6]',
    anomaly: 'bg-[#ffcdce] text-[#a80206] dark:bg-[#54272a] dark:text-[#ffa3a5]',
};

const RiskBadge = ({ level, className = '' }) => (
    <span className={`pill ${STYLES[level?.toLowerCase()] || 'bg-control text-muted'} ${className}`}>
        {level || 'Unknown'}
    </span>
);

export default RiskBadge;
