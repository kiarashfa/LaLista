import type { BrandConfig } from './brand.ts';

/**
 * Social card of LaLista: the one image used for link previews and for the GitHub social preview.
 * Edit the values below and run `npm run brand`; the layout itself is in brand.ts.
 * Paths are relative to the folder that holds `public/`.
 */
export default {
  name: 'LaLista',
  // The wordmark as HTML. The families are the ones listed in `fonts`; an accent letter is a coloured span.
  wordmark: `<span style="font-family:Fraunces;font-weight:600"><span style="color:#e08a2e">¡</span>LaLista<span style="color:#e08a2e">!</span></span>`,
  wordmarkSize: 150,
  // One short creative line, specific to this project.
  line: 'Spanish as it is spoken in Spain.',
  background: '#14120f',
  // Accent: rules, diamonds, first glow and most lights. Secondary: second glow and some lights.
  primary: '#e08a2e',
  secondary: '#489888',
  // The icon tile shown on the card.
  icon: 'public/icon-512.png',
  bodyFont: 'Inter',
  fonts: [
    { family: 'Fraunces', file: 'scripts/brand/fonts/fraunces-600-normal.woff', weight: 600 },
    { family: 'Inter', file: 'scripts/brand/fonts/inter-400-normal.woff', weight: 400 },
  ],
  output: 'public/og-image.jpg',
} satisfies BrandConfig;
