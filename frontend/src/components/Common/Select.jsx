import { useEffect, useId, useRef, useState } from 'react';
import Icon from './Icon';

/**
 * Dropdown list in the Vortex style. The browser's own list can't be styled.
 * Works with the keyboard like a normal one: arrows, Home, End, Enter, Escape and typing a name.
 */
const Select = ({ id, label, options, value, onChange, icon, disabled, className = '' }) => {
    const listId = useId();
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);
    const box = useRef(null);
    const list = useRef(null);
    const typed = useRef({ text: '', time: 0 });
    const chosen = options.findIndex((option) => option.value === value);

    useEffect(() => {
        if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
    }, [open, active]);

    // Some browsers don't focus a clicked button, so losing focus alone can't close the list
    useEffect(() => {
        if (!open) return undefined;
        const close = (event) => { if (!box.current?.contains(event.target)) setOpen(false); };
        document.addEventListener('pointerdown', close);
        return () => document.removeEventListener('pointerdown', close);
    }, [open]);

    const show = () => { setActive(Math.max(chosen, 0)); setOpen(true); };
    const pick = (index) => {
        setOpen(false);
        if (options[index] && index !== chosen) onChange(options[index].value);
    };

    const onKeyDown = (event) => {
        const { key } = event;
        if (Date.now() - typed.current.time > 700) typed.current.text = '';
        const last = options.length - 1;
        const moves = { ArrowDown: Math.min(active + 1, last), ArrowUp: Math.max(active - 1, 0), Home: 0, End: last };
        if (key === 'Tab') { setOpen(false); return; }
        if (key === 'Escape') {
            if (!open) return;
            setOpen(false); // Only the list closes, not the window around it
        } else if (key === 'Enter' || (key === ' ' && !typed.current.text)) {
            if (open) pick(active); else show();
        } else if (key in moves) {
            if (open) setActive(moves[key]); else show();
        } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
            const text = typed.current.text + key.toLowerCase();
            typed.current = { text, time: Date.now() };
            const found = options.findIndex((option) => option.label.toLowerCase().startsWith(text));
            if (!open) show();
            if (found >= 0) setActive(found);
        } else return;
        event.preventDefault();
        event.stopPropagation();
    };

    return (
        <span ref={box} className={`relative inline-block ${className}`}>
            <button
                type="button"
                id={id}
                role="combobox"
                aria-label={label}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={open ? listId : undefined}
                aria-activedescendant={open ? `${listId}-${active}` : undefined}
                disabled={disabled}
                onClick={() => (open ? setOpen(false) : show())}
                onKeyDown={onKeyDown}
                onBlur={() => setOpen(false)}
                className={`field-box w-full h-[35px] flex items-center gap-2 pr-2 text-[13px] font-semibold text-ink ${icon ? 'pl-[2px]' : 'pl-3'}`}
            >
                {icon && <span className="w-8 h-[29px] shrink-0 rounded-[7px] bg-control flex items-center justify-center"><Icon name={icon} mono /></span>}
                {/* Every name is laid out unseen, so the box keeps its width when the choice changes */}
                <span className="grid flex-1 min-w-0 text-left whitespace-nowrap">
                    <span className="[grid-area:1/1] truncate">{options[chosen]?.label ?? '–'}</span>
                    {options.length <= 12 && options.map((option) => <span key={option.value} aria-hidden="true" className="[grid-area:1/1] invisible h-0 overflow-hidden">{option.label}</span>)}
                </span>
                <Icon name="chevron-down" mono className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
                <ul
                    ref={list}
                    id={listId}
                    role="listbox"
                    aria-label={label}
                    onMouseDown={(event) => event.preventDefault()}
                    className="absolute left-0 top-full mt-1.5 z-30 min-w-full max-h-60 overflow-y-auto thin-scroll p-1 card !rounded-xl shadow-xl animate-fade-in"
                >
                    {options.map((option, index) => (
                        <li
                            key={option.value}
                            id={`${listId}-${index}`}
                            role="option"
                            aria-selected={index === chosen}
                            onMouseMove={() => index !== active && setActive(index)}
                            onClick={() => pick(index)}
                            className={`px-3 py-[7px] rounded-lg text-[13px] whitespace-nowrap cursor-pointer ${index === chosen ? 'bg-selected font-semibold text-ink' : index === active ? 'bg-hover font-medium text-ink' : 'font-medium text-muted'}`}
                        >
                            {option.label}
                        </li>
                    ))}
                </ul>
            )}
        </span>
    );
};

export default Select;
