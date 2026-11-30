import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

/** Static export: `pnpm build` writes a self-contained site to out/.
 *  BASE_PATH (e.g. /aws-reinvent-2026) serves the site from a subpath, as GitHub Pages does. */
const basePath = process.env.BASE_PATH || '';

/** Short hash of catalog.json: the browser keeps its cached catalog until this changes. */
function catalogVersion() {
  try {
    return createHash('sha256').update(readFileSync('../ingestion/output/catalog.json')).digest('hex').slice(0, 12);
  } catch {
    return 'missing';
  }
}

export default {
  output: 'export',
  agentRules: false,
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_CATALOG_VERSION: catalogVersion() },
};
