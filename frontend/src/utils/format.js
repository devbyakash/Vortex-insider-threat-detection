export const number = (value) => (value == null ? '–' : Number(value).toLocaleString('en-US'));

export const signed = (value, digits = 0) =>
    `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(digits)}`;

export const score = (value, digits = 3) => {
    if (value == null) return '–';
    const text = value.toFixed(digits);
    return Number(text) === 0 ? text.replace('-', '') : text.replace('-', '−');
};

/** user_023 -> User 023 */
export const userLabel = (id = '') => id.replace(/^user_/i, 'User ');

/** Timestamps come as 'YYYY-MM-DD HH:MM:SS', without a time zone. */
export const dateTime = (value) =>
    new Date(value.replace(' ', 'T')).toLocaleString('en-GB', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit',
    });

/** 'YYYY-MM-DD' as a short label, e.g. { weekday: 'short' } -> Mon */
export const day = (date, options = { day: 'numeric', month: 'short' }) =>
    new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', options);

export const duration = (hours) => {
    if (hours < 1) return `${Math.round(hours * 60)} minutes`;
    if (hours < 24) return `${hours.toFixed(1)} hours`;
    return `${(hours / 24).toFixed(1)} days`;
};
