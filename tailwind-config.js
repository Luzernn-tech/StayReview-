/**
 * Tailwind CDN configuration.
 * Must load AFTER https://cdn.tailwindcss.com and BEFORE page content renders.
 */
tailwind.config = {
  theme: {
    extend: {
      colors: {
        alabaster: '#F7F5F0',
        ivory: '#FFFFFF',
        parchment: '#EFECE4',
        sand: '#E4DFD3',
        forest: '#1D231E',
        charcoal: '#283029',
        brass: '#9E825C',
        'brass-dark': '#7D6443',
        'brass-light': '#C7AE8B',
        sage: '#6E7D70',
        muted: '#696E66'
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        'editorial': '0 18px 45px -15px rgba(29, 35, 30, 0.08)',
        'editorial-hover': '0 26px 55px -12px rgba(29, 35, 30, 0.14)',
        'floating': '0 24px 60px rgba(20, 26, 21, 0.24)'
      }
    }
  }
};
