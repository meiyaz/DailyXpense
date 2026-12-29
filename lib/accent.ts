// Accent colours. Each one has a shade for light screens and one for dark screens,
// both dark enough to carry white button text.

export const ACCENTS = {
    blue: { name: 'Blue', light: '#2563eb', dark: '#3b82f6' },
    green: { name: 'Green', light: '#047857', dark: '#059669' },
    rose: { name: 'Rose', light: '#e11d48', dark: '#f43f5e' },
    amber: { name: 'Amber', light: '#b45309', dark: '#d97706' },
    violet: { name: 'Violet', light: '#7c3aed', dark: '#8b5cf6' },
    cyan: { name: 'Cyan', light: '#0e7490', dark: '#0891b2' },
} as const;

export type AccentColor = keyof typeof ACCENTS;

// Older versions saved "emerald" for everyone, although the app was always blue
export const toAccent = (saved: unknown): AccentColor =>
    typeof saved === 'string' && Object.prototype.hasOwnProperty.call(ACCENTS, saved) ? (saved as AccentColor) : 'blue';

// "#2563eb" => "37 99 235", the form the Tailwind "primary" colour needs
export const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');
