import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        lv1: 'var(--bg_lv1)',
        lv2: 'var(--bg_lv2)',
        lv3: 'var(--bg_lv3)',
        main: 'var(--text_main)',
        sub: 'var(--text_sub)',
        sub2: 'var(--text_sub2)',
        theme: 'var(--theme)',
        accent: 'var(--accent)',
        pos: 'var(--pos)',
        neg: 'var(--neg)',
        border: { main: 'var(--border_main)', sub: 'var(--border_sub)' },
      },
      backgroundColor: {
        lv1: 'var(--bg_lv1)',
        lv2: 'var(--bg_lv2)',
        lv3: 'var(--bg_lv3)',
        theme: 'var(--theme)',
        accent: 'var(--accent)',
      },
      textColor: {
        'on-theme': 'var(--theme_text)',
        main: 'var(--text_main)',
        sub: 'var(--text_sub)',
        sub2: 'var(--text_sub2)',
        theme: 'var(--theme)',
        accent: 'var(--accent)',
        pos: 'var(--pos)',
        neg: 'var(--neg)',
      },
      borderColor: {
        'border-main': 'var(--border_main)',
        'border-sub': 'var(--border_sub)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
    },
  },
  plugins: [],
}

export default config
