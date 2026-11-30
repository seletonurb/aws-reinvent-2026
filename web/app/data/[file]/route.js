// Serves the latest datasets straight from ../ingestion/output (read per request in dev,
// copied into out/data/ by `pnpm build`). The site never runs the ingestion step itself.
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const DATA_DIR = path.join(process.cwd(), '..', 'ingestion', 'output');
// Optional files: served empty when missing. catalog.json is required.
const EMPTY = {
  'personal.json': '{"reserved":[],"favorites":[]}',
  'plan.json': '{"days":[]}',
};

export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => ['catalog.json', 'personal.json', 'plan.json'].map((file) => ({ file }));

export async function GET(_request, { params }) {
  const { file } = await params;
  const body = await readFile(path.join(DATA_DIR, file), 'utf-8').catch(() => EMPTY[file]);
  if (body === undefined) return new Response(`Missing ${file}: run the ingestion step`, { status: 404 });
  return new Response(body, { headers: { 'content-type': 'application/json' } });
}
