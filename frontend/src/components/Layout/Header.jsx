import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Icon from '../Common/Icon';
import RiskBadge from '../Common/RiskBadge';
import { useLoad } from '../../hooks/useLoad';
import { useTheme } from '../../hooks/useTheme';
import { getRiskEvents } from '../../services/api';
import { dateTime, userLabel } from '../../utils/format';

const LatestAlerts = ({ onClose }) => {
    const { data, error, loading } = useLoad(() => getRiskEvents({ risk_level: 'High', sort_by: 'timestamp', limit: 5 }));
    return (
        <div className="absolute right-0 top-full mt-2 w-72 z-50 card card-md shadow-xl overflow-hidden animate-fade-in">
            <h2 className="px-4 py-3 text-xs font-bold border-b border-line">Latest high-risk events</h2>
            {loading && <p className="p-4 text-xs text-faint">Loading…</p>}
            {error && <p className="p-4 text-xs text-faint">The Vortex server is not answering.</p>}
            {data?.length === 0 && <p className="p-4 text-xs text-faint">No high-risk events.</p>}
            {data?.map((event) => (
                <Link key={event.event_id} to={`/event/${event.event_id}`} onClick={onClose} className="flex items-center justify-between px-4 py-2.5 border-b border-line hover:bg-hover">
                    <span>
                        <span className="block text-xs font-semibold">{userLabel(event.user_id)}</span>
                        <span className="block text-[11px] text-faint">{dateTime(event.timestamp)}</span>
                    </span>
                    <RiskBadge level={event.risk_level} />
                </Link>
            ))}
            <Link to="/alerts" onClick={onClose} className="block px-4 py-2.5 text-center text-xs font-semibold hover:bg-hover">View all alerts</Link>
        </div>
    );
};

const Header = ({ onMenu }) => {
    const [theme, setTheme] = useTheme();
    const [open, setOpen] = useState(false);
    const box = useRef(null);
    const dark = theme === 'dark';

    useEffect(() => {
        if (!open) return undefined;
        const close = (event) => {
            if (event.key === 'Escape' || (event.type === 'mousedown' && !box.current?.contains(event.target))) setOpen(false);
        };
        document.addEventListener('mousedown', close);
        document.addEventListener('keydown', close);
        return () => {
            document.removeEventListener('mousedown', close);
            document.removeEventListener('keydown', close);
        };
    }, [open]);

    return (
        <header className="h-[57px] shrink-0 flex items-center gap-3 pl-4 pr-4 lg:pl-[29px] lg:pr-[26px]">
            <button type="button" onClick={onMenu} aria-label="Open menu" className="lg:hidden p-1.5 -ml-1.5 text-muted"><Menu size={20} /></button>
            <Link to="/" className="flex items-center gap-2 mr-auto">
                <Icon name="logo" />
                <span className="text-[18.88px] font-black tracking-tight">VORTEX</span>
            </Link>

            <div className="relative" ref={box}>
                <button
                    type="button"
                    onClick={() => setOpen(!open)}
                    aria-expanded={open}
                    aria-label="Notifications"
                    className="flex items-center justify-center gap-2 h-7 px-2 sm:w-[114px] rounded-[9px] bg-control border border-control-line text-[10px] font-semibold text-muted"
                >
                    <Icon name="notification" mono />
                    <span className="hidden sm:inline">Notification</span>
                </button>
                {open && <LatestAlerts onClose={() => setOpen(false)} />}
            </div>

            <button
                type="button"
                role="switch"
                aria-checked={dark}
                aria-label="Dark mode"
                onClick={() => setTheme(dark ? 'light' : 'dark')}
                className="relative flex w-[68px] h-7 rounded-[27px] bg-control border border-control-line"
            >
                <span className={`absolute top-px left-px w-[34px] h-6 rounded-[27px] bg-knob transition-transform ${dark ? 'translate-x-[30px]' : ''}`} />
                <span className="relative flex-1 h-full flex items-center justify-center"><Icon name="sun" mono /></span>
                <span className="relative flex-1 h-full flex items-center justify-center"><Icon name="moon" mono /></span>
            </button>
        </header>
    );
};

export default Header;
