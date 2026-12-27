import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Loads data for a page. It loads again when `key` changes or `reload()` is called.
 * The previous data stays available while the new data is loading.
 */
export function useLoad(load, key = '') {
    const [state, setState] = useState({ token: null, data: null, error: null });
    const [attempt, setAttempt] = useState(0);
    const token = `${key}#${attempt}`;

    const latestLoad = useRef(load);
    useEffect(() => { latestLoad.current = load; });

    useEffect(() => {
        let active = true;
        latestLoad.current().then(
            (data) => active && setState({ token, data, error: null }),
            (error) => {
                console.error('Loading failed:', error);
                if (active) setState((previous) => ({ ...previous, token, error }));
            }
        );
        return () => { active = false; };
    }, [token]);

    const reload = useCallback(() => setAttempt((n) => n + 1), []);
    return { data: state.data, error: state.error, loading: state.token !== token, reload };
}
