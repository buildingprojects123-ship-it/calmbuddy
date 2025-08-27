module.exports = {
  darkMode: 'class',
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
    './app/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        emerald: {
          50: '#e6fff2',
          100: '#c6ffe2',
          200: '#a6ffd2',
          300: '#6fffc2',
          400: '#14b8a6',
          500: '#10a37f',
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
        },
        slate: {
          950: '#0f172a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui'],
        heading: ['Inter', 'ui-sans-serif', 'system-ui'],
      },
      boxShadow: {
        'soft': '0 4px 24px 0 rgba(16,185,129,0.10)',
        'emerald': '0 8px 32px 0 rgba(16,185,129,0.12)',
      },
      borderRadius: {
        'xl': '1.25rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      spacing: {
        'section': '4.5rem',
      },
    },
  },
  plugins: [],
}