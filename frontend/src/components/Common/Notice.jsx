/** Message shown in place of content: an error, or nothing to show. */
const Notice = ({ title, children, action, onAction }) => (
    <div className="card flex flex-col items-center text-center px-6 py-14">
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="text-sm text-faint mt-2 max-w-md">{children}</p>
        {action && <button type="button" onClick={onAction} className="btn-secondary mt-5">{action}</button>}
    </div>
);

export const LoadError = ({ error, onRetry }) => (
    <Notice title="Can't load this page" action="Try again" onAction={onRetry}>
        {error?.response
            ? error.response.data?.detail || 'The Vortex server returned an error.'
            : 'The Vortex server is not answering. Check that it is running, then try again.'}
    </Notice>
);

export default Notice;
