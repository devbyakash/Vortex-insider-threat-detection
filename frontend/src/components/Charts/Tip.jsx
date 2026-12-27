/** Hover label. Put it inside an element with the classes "relative group/tip". */
const Tip = ({ children }) => (
    <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-20 whitespace-nowrap rounded-md bg-strong text-card text-[11px] font-medium px-2 py-1 hidden group-hover/tip:block group-focus-visible/tip:block"
    >
        {children}
    </span>
);

export default Tip;
