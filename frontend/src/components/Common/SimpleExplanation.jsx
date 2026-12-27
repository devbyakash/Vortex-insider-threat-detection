import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { getSimpleExplanation } from '../../services/api';

const SOURCE = {
    off: 'Standard text. The AI is switched off.',
    unavailable: 'Standard text. The AI could not be reached, so check that Ollama is running.',
    refused: "Standard text. The AI's version did not match the facts, so it is not shown.",
    short: 'Standard text. There was too little to tell for the AI.',
};

/** Explains one event in simple words, when asked: the AI needs some time and memory. */
const SimpleExplanation = ({ eventId }) => {
    const [state, setState] = useState('idle');
    const [result, setResult] = useState(null);
    const open = useRef(true);
    useEffect(() => {
        open.current = true;
        return () => { open.current = false; };
    }, []);

    const explain = async () => {
        setState('working');
        try {
            const answer = await getSimpleExplanation(eventId);
            if (!open.current) return;
            setResult(answer);
            setState('done');
        } catch (error) {
            console.error('AI explanation failed:', error);
            if (open.current) setState('failed');
        }
    };

    const working = state === 'working';
    return (
        <section className="card px-6 py-5" aria-live="polite" aria-busy={working}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <span className="w-9 h-9 shrink-0 rounded-xl bg-danger-soft text-danger flex items-center justify-center"><Sparkles size={17} aria-hidden="true" /></span>
                    <div>
                        <h2 className="text-[15px] font-semibold text-strong">In simple words</h2>
                        {state !== 'done' && <p className="text-xs text-faint mt-0.5">{working ? 'Writing. This can take up to a minute.' : state === 'failed' ? 'That did not work. Please try again.' : 'Let the AI explain this alert without technical terms.'}</p>}
                    </div>
                </div>
                {state !== 'done' && <button type="button" onClick={explain} disabled={working} className="btn-primary disabled:opacity-60">{working ? 'Writing…' : state === 'failed' ? 'Try again' : 'Explain with AI'}</button>}
            </div>
            {working && (
                <div aria-hidden="true" className="mt-4 space-y-2.5 animate-pulse">
                    {['w-full', 'w-11/12', 'w-2/3'].map((width) => <div key={width} className={`h-3 rounded-full bg-track ${width}`} />)}
                </div>
            )}
            {state === 'done' && (
                <div className="mt-4 space-y-3 animate-fade-in">
                    <p className="text-[15px] leading-relaxed text-ink">{result.summary}</p>
                    <p className="text-[13px] leading-relaxed text-muted"><strong className="font-semibold text-strong">Why it matters:</strong> {result.meaning}</p>
                    <p className="text-[11px] text-faint">{result.by_ai ? "The first part was written by the AI on this computer and checked against the event's facts." : SOURCE[result.reason]}</p>
                </div>
            )}
        </section>
    );
};

export default SimpleExplanation;
