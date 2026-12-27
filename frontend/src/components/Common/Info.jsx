import { useId } from 'react';
import Icon from './Icon';

/** Small "i" mark that explains a number on hover or keyboard focus. */
const Info = ({ text, align = 'left' }) => {
    const id = useId();
    return (
        <span className="relative inline-flex group/info align-middle">
            <button type="button" aria-label="What is this?" aria-describedby={id} className="p-1 -m-1 cursor-help rounded-full">
                <Icon name="info" mono />
            </button>
            <span
                id={id}
                role="tooltip"
                className={`pointer-events-none absolute top-full ${align === 'right' ? 'right-0' : 'left-0'} mt-2 w-56 z-30 rounded-lg bg-strong text-card text-[11px] leading-snug font-medium px-3 py-2 hidden group-hover/info:block group-focus-within/info:block`}
            >
                {text}
            </span>
        </span>
    );
};

export default Info;
