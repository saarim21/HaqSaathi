/** @type {import('tailwindcss').Config} */
// Palette inspired by Wispr Flow's site: warm cream, ink, sand, lavender CTA, deep teal, amber/orange accents.
const c = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  content: ['./frontend/index.html', './frontend/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Values live in frontend/src/index.css as RGB channels so dark mode swaps every class at once.
      colors: {
        cream: c('cream'),
        paper: c('paper'),
        sand: { DEFAULT: c('sand'), 200: c('sand-200'), 400: c('sand-400'), 600: c('sand-600') },
        ink: { DEFAULT: c('ink'), soft: c('ink-soft'), muted: c('ink-muted') },
        lilac: { DEFAULT: c('lilac'), 200: c('lilac-200'), 600: c('lilac-600') },
        flame: c('flame'),
        blush: c('blush'),
        // "brand" = deep teal (verified / selected states)
        brand: { 50: c('brand-50'), 100: c('brand-100'), 500: c('brand-500'), 600: c('brand-600'), 700: c('brand-600'), 900: c('brand-900') },
        // "saffron" = amber (warnings, demo, needs-confirmation)
        saffron: { 100: c('saffron-100'), 500: c('saffron-500'), 700: c('saffron-700') },
        // "danger" = missing documents
        danger: { 100: c('danger-100'), 700: c('danger-700') },
      },
      fontFamily: {
        sans: ['Figtree', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        serif: ['"EB Garamond"', '"Noto Serif Devanagari"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
