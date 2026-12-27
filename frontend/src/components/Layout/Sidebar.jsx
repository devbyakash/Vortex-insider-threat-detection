import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../Common/Icon';

const NAV_ITEMS = [
    { path: '/', icon: 'dashboard', label: 'Dashboard' },
    { path: '/alerts', icon: 'alert', label: 'Alerts', also: '/event/' },
    { path: '/users', icon: 'user', label: 'Users', also: '/user/' },
    { path: '/chains', icon: 'link', label: 'Attack Chain' },
    { path: '/trajectories', icon: 'chart', label: 'Risk Trajectories' },
    { path: '/analytics', icon: 'analytics', label: 'Analytics' },
];

const ITEM = 'flex items-center gap-2.5 w-[220px] h-[38px] pl-[11px] rounded-[7px] border text-sm font-semibold text-muted text-left';

const Sidebar = ({ open, onClose, onTestMode }) => {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [query, setQuery] = useState('');

    const search = (event) => {
        event.preventDefault();
        const text = query.trim();
        if (!text) return;
        navigate(/^user_\d+$/i.test(text) ? `/user/${text.toLowerCase()}` : `/alerts?search=${encodeURIComponent(text)}`);
        setQuery('');
        onClose();
    };

    return (
        <>
            {open && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={onClose} />}
            <aside
                className={`fixed lg:static inset-y-0 left-0 z-50 w-[277px] shrink-0 flex flex-col bg-page pt-3 lg:pt-[11px] transition-transform lg:translate-x-0 lg:visible ${open ? 'translate-x-0' : '-translate-x-full invisible'}`}
            >
                <form onSubmit={search} role="search" className="ml-[26px] flex items-center gap-2 w-[215px] h-7 px-2 field-box !rounded-lg !bg-field">
                    <Icon name="search" mono />
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search"
                        aria-label="Search for a user or event ID"
                        className="flex-1 min-w-0 bg-transparent text-[11px] text-ink placeholder:text-faint"
                    />
                </form>

                <h2 className="ml-[26px] mt-6 mb-4 text-base font-bold text-muted">Menu</h2>
                <nav aria-label="Main" className="ml-[26px] flex-1 overflow-y-auto">
                    {NAV_ITEMS.map((item) => {
                        const active = item.also && pathname.startsWith(item.also);
                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end
                                onClick={onClose}
                                className={({ isActive }) => `${ITEM} ${isActive || active ? 'bg-hover border-card-line' : 'border-transparent hover:bg-hover'}`}
                            >
                                <Icon name={item.icon} mono />
                                {item.label}
                            </NavLink>
                        );
                    })}
                    <button type="button" onClick={() => { onClose(); onTestMode(); }} className={`${ITEM} border-transparent hover:bg-hover`}>
                        <Icon name="test-tube" mono />
                        Test Mode
                    </button>
                </nav>

                <div className="mx-[11px] border-t border-control-line py-2 pl-[15px]">
                    <NavLink
                        to="/settings"
                        onClick={onClose}
                        className={({ isActive }) => `${ITEM} ${isActive ? 'bg-hover border-card-line' : 'border-transparent hover:bg-hover'}`}
                    >
                        <Icon name="settings" mono />
                        Settings
                    </NavLink>
                </div>
            </aside>
        </>
    );
};

export default Sidebar;
