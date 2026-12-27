import { useState } from 'react';
import Layout from '../components/Layout/Layout';
import Select from '../components/Common/Select';
import Segmented from '../components/Common/Segmented';
import { useLoad } from '../hooks/useLoad';
import { useTheme } from '../hooks/useTheme';
import { getModelMetrics } from '../services/api';
import { dateTime, number } from '../utils/format';

const FREQUENCIES = ['Immediate', 'Hourly Digest', 'Daily Digest', 'Off'];

const Section = ({ title, note, children }) => (
    <section className="card px-6 py-5">
        <h2 className="text-[15px] font-semibold text-strong">{title}</h2>
        {note && <p className="text-xs text-faint mt-1">{note}</p>}
        <div className="mt-3 divide-y divide-line">{children}</div>
    </section>
);

const Row = ({ label, help, children }) => (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
        <span className="text-[13px] font-medium">{label}{help && <span className="block text-xs font-normal text-faint mt-0.5">{help}</span>}</span>
        {children}
    </div>
);

const Settings = () => {
    const [theme, setTheme] = useTheme();
    const { data: metrics } = useLoad(getModelMetrics);
    const [config, setConfig] = useState({
        anomalyThreshold: 0.15, alertFrequency: 'Immediate', dataRetention: 90, notificationEmails: 'security@vortex-defense.com',
    });
    const set = (changes) => setConfig((previous) => ({ ...previous, ...changes }));

    return (
        <Layout title="Settings">
            <div className="max-w-3xl space-y-5">
                <Section title="Appearance">
                    <Row label="Theme"><Segmented label="Theme" options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} value={theme} onChange={setTheme} /></Row>
                </Section>
                <Section title="Detection model">
                    <Row label="Last trained"><span className="text-[13px] font-semibold">{metrics ? dateTime(metrics.model_last_trained.slice(0, 19)) : '–'}</span></Row>
                    <Row label="Events used"><span className="text-[13px] font-semibold">{number(metrics?.total_events)}</span></Row>
                </Section>
                <Section title="Detection and alerts" note="Preview only. These controls are not connected to the server yet, so changes are not saved.">
                    <Row label="Anomaly threshold" help="Lower means more alerts.">
                        <span className="flex items-center gap-3"><input type="range" aria-label="Anomaly threshold" min="0" max="1" step="0.05" value={config.anomalyThreshold} onChange={(event) => set({ anomalyThreshold: Number(event.target.value) })} className="accent-danger-fill" /><span className="font-mono text-xs w-8">{config.anomalyThreshold.toFixed(2)}</span></span>
                    </Row>
                    <Row label="Alert emails" help="How often to send a summary."><Select label="Alert emails" options={FREQUENCIES.map((name) => ({ value: name, label: name }))} value={config.alertFrequency} onChange={(name) => set({ alertFrequency: name })} /></Row>
                    <Row label="Send to"><input type="email" aria-label="Send to" value={config.notificationEmails} onChange={(event) => set({ notificationEmails: event.target.value })} className="input-field w-full sm:w-72" /></Row>
                    <Row label="Keep logs for" help="Days"><input type="number" aria-label="Keep logs for, in days" min="1" value={config.dataRetention} onChange={(event) => set({ dataRetention: event.target.value })} className="input-field w-24" /></Row>
                </Section>
            </div>
        </Layout>
    );
};

export default Settings;
