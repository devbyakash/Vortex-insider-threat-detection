import { useSyncExternalStore } from 'react';

const KEY = 'vortex-theme';
const listeners = new Set();
const current = () => document.documentElement.dataset.theme || 'light';

function apply(theme) {
    document.documentElement.dataset.theme = theme;
    listeners.forEach((listener) => listener());
}

/** Set the saved theme before the first paint. */
export function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch { /* storage is blocked */ }
    apply(saved === 'dark' ? 'dark' : 'light');
}

function setTheme(theme) {
    try { localStorage.setItem(KEY, theme); } catch { /* storage is blocked */ }
    apply(theme);
}

export function useTheme() {
    const theme = useSyncExternalStore((listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
    }, current);
    return [theme, setTheme];
}
