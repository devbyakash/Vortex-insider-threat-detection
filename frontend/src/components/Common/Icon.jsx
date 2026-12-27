const files = import.meta.glob('../../assets/icons/*.svg', { eager: true, query: '?url', import: 'default' });

/** An icon from the Vortex design. It keeps the size it was drawn at. `mono` icons follow dark mode. */
const Icon = ({ name, mono = false, className = '' }) => (
    <img
        src={files[`../../assets/icons/${name}.svg`]}
        alt=""
        aria-hidden="true"
        className={`shrink-0 max-w-none ${mono ? 'icon-mono' : ''} ${className}`}
    />
);

export default Icon;
