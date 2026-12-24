/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        agro: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          950: '#0a2e1a',
        },
        tierra: {
          50: '#f7f6f2',
          100: '#efede6',
          200: '#e2dfd5',
        },
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 23, 42, 0.05), 0 6px 20px -6px rgba(20, 83, 45, 0.08)',
        'card-hover': '0 10px 28px -8px rgba(20, 83, 45, 0.16), 0 2px 6px rgba(15, 23, 42, 0.04)',
      },
    },
  },
  plugins: [],
};
