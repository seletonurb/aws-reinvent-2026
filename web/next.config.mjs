/** Static export: `npm run build` writes a self-contained site to out/.
 *  BASE_PATH (e.g. /aws-reinvent-2026) serves the site from a subpath, as GitHub Pages does. */
const basePath = process.env.BASE_PATH || '';

export default {
  output: 'export',
  agentRules: false,
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};
