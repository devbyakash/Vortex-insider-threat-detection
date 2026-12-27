/** Row of choices such as Day / Week / Month. The grey selection slides to the chosen one. */
const Segmented = ({ options, value, onChange, label }) => {
    const chosen = options.findIndex((option) => option.value === value);
    return (
        // Equal widths, so the selection only has to move by its own width
        <div role="group" aria-label={label} className="relative inline-grid grid-flow-col auto-cols-fr h-8 p-[3px] bg-card border border-card-line rounded-[10px]">
            {chosen >= 0 && (
                <span
                    aria-hidden="true"
                    className="absolute inset-y-[3px] left-[3px] rounded-[7px] bg-selected transition-transform duration-300 ease-[cubic-bezier(0.3,0.8,0.3,1)]"
                    style={{ width: `calc((100% - 6px) / ${options.length})`, transform: `translateX(${chosen * 100}%)` }}
                />
            )}
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={option.value === value}
                    onClick={() => onChange(option.value)}
                    className={`relative px-3.5 rounded-[7px] text-[11px] font-semibold text-center whitespace-nowrap transition-colors duration-200 ${option.value === value ? 'text-ink' : 'text-muted hover:text-ink'}`}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
};

export default Segmented;
