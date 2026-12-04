import { defineSite } from './standards/site.ts';

// The build uses the project path on CI (and with DEPLOY_BASE=1), the root otherwise (astro.config.mjs).
const deployed = process.env['GITHUB_ACTIONS'] === 'true' || process.env['DEPLOY_BASE'] === '1';

export default defineSite({
  name: 'LaLista',
  dir: 'dist',
  base: deployed ? '/LaLista/' : '/',
});
