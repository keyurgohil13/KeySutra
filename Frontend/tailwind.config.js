export default {
  darkMode: ['class', '[data-theme="dark"]'],
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
    './index.html',
    './public/index.html',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        ks: {
          bg: 'var(--ks-bg-app)',
          surface: 'var(--ks-bg-surface)',
          secondary: 'var(--ks-bg-secondary)',
          elevated: 'var(--ks-bg-elevated)',
          muted: 'var(--ks-bg-muted)',
          heading: 'var(--ks-text-heading)',
          body: 'var(--ks-text-body)',
          subtle: 'var(--ks-text-muted)',
          primary: 'var(--ks-brand-primary)',
          'primary-hover': 'var(--ks-brand-primary-hover)',
          sienna: 'var(--ks-brand-secondary)',
          copper: 'var(--ks-brand-accent)',
          border: 'var(--ks-border)',
          'border-strong': 'var(--ks-border-strong)',
          ai: 'var(--ks-ai-accent)',
          'ai-soft': 'var(--ks-ai-soft)',
          terracotta: '#8E3214',
          peach: '#F6B58D',
          sandstone: '#E2B69D',
          ivory: '#F5DCC3',
          brown: '#35251E',
          teal: '#397F78',
        },
      },
      boxShadow: {
        'ks-xs': 'var(--ks-shadow-xs)',
        'ks-sm': 'var(--ks-shadow-sm)',
        'ks-md': 'var(--ks-shadow-md)',
        'ks-lg': 'var(--ks-shadow-lg)',
      },
    },
  },
  plugins: [],
};
