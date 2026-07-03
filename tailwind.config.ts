import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: 'media',
  theme: {
    extend: {
      colors: {
        sysbg: 'var(--sysbg)',
        card: 'var(--card)',
        card2: 'var(--card2)',
        label: 'var(--label)',
        label2: 'var(--label2)',
        label3: 'var(--label3)',
        sep: 'var(--sep)',
        fill: 'var(--fill)',
        fill2: 'var(--fill2)',
        tint: 'var(--tint)',
        green: 'var(--green)',
        red: 'var(--red)',
        orange: 'var(--orange)',
        yellow: 'var(--yellow)',
        purple: 'var(--purple)',
        teal: 'var(--teal)',
        pink: 'var(--pink)',
        indigo: 'var(--indigo)',
        gray5: 'var(--gray5)',
      },
      borderRadius: {
        ios: '16px',
        'ios-sm': '12px',
      },
      boxShadow: {
        sheet: '0 -8px 40px rgba(0,0,0,0.18)',
        card: '0 1px 3px rgba(0,0,0,0.04)',
      },
    },
  },
  plugins: [],
};

export default config;
