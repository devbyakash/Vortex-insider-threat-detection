import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import SimulationPanel from '../Simulation/SimulationPanel';

/** Frame around every page: top bar, menu, and the grey panel that scrolls. */
export const Shell = () => {
    const [menuOpen, setMenuOpen] = useState(false);
    const [testMode, setTestMode] = useState(false);
    // Counts injections, so the open page loads again with the new events
    const [version, setVersion] = useState(0);

    return (
        <div className="h-dvh flex flex-col bg-page overflow-hidden">
            <Header onMenu={() => setMenuOpen(true)} />
            <div className="flex-1 min-h-0 flex">
                <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} onTestMode={() => setTestMode(true)} />
                <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden thin-scroll bg-panel border-t-2 lg:border-l-2 border-panel-line lg:rounded-tl-[13px]">
                    <Outlet key={version} />
                </main>
            </div>
            {testMode && <SimulationPanel onClose={() => setTestMode(false)} onInjected={() => setVersion((n) => n + 1)} />}
        </div>
    );
};

/** Title row and content of one page. `fill` lets the content use the full height of the screen. */
const Layout = ({ children, title, titleClass = 'text-[28px]', actions, fill = false }) => {
    useEffect(() => { document.title = title ? `${title} · Vortex` : 'Vortex'; }, [title]);
    return (
        <div className={`max-w-[1180px] mx-auto px-4 sm:px-6 py-5 sm:py-7 ${fill ? 'xl:min-h-full xl:flex xl:flex-col' : ''}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6 min-h-9">
                <h1 className={`${titleClass} font-bold leading-tight sm:pl-3 break-words min-w-0`}>{title}</h1>
                {actions}
            </div>
            {children}
        </div>
    );
};

export default Layout;
