import {createHash} from 'node:crypto';
import {readdir, readFile, unlink, writeFile} from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(process.argv[2] || '../dist/sparkle-release-candidate');
const assetRoot = path.join(root, 'assets');
const entries = await readdir(assetRoot, {withFileTypes: true});
const generated = entries.filter(entry => entry.isFile());
const replacements = new Map();

for (const entry of generated) {
  const oldName = entry.name;
  const bytes = await readFile(path.join(assetRoot, oldName));
  const ext = path.extname(oldName).toLowerCase();
  const stem = path.basename(oldName, path.extname(oldName))
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '') || 'asset';
  const contentHash = createHash('sha256').update(bytes).digest('hex');
  replacements.set(oldName, `${stem}-${contentHash}${ext}`);
}

const textExtensions = new Set(['.css', '.html', '.js', '.json', '.map', '.mjs', '.svg', '.txt', '.xml']);
const allFiles = [];
async function walk(directory) {
  for (const entry of await readdir(directory, {withFileTypes: true})) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(absolute);
    else if (entry.isFile()) allFiles.push(absolute);
  }
}
await walk(root);

for (const absolute of allFiles) {
  const original = await readFile(absolute);
  let output = original;
  if (textExtensions.has(path.extname(absolute).toLowerCase())) {
    let source = original.toString('utf8');
    for (const [oldName, newName] of replacements) {
      if (oldName !== newName) source = source.replaceAll(oldName, newName);
    }
    output = Buffer.from(source, 'utf8');
  }
  const parent = path.dirname(absolute);
  const newName = parent === assetRoot ? replacements.get(path.basename(absolute)) : undefined;
  const destination = newName ? path.join(parent, newName) : absolute;
  if (destination !== absolute) await writeFile(destination, output);
  else if (!output.equals(original)) await writeFile(absolute, output);
}

for (const [oldName, newName] of replacements) {
  if (oldName !== newName) await unlink(path.join(assetRoot, oldName));
}

const normalized = (await readdir(assetRoot, {withFileTypes: true}))
  .filter(entry => entry.isFile())
  .map(entry => entry.name);
if (normalized.some(name => /[A-Z]/.test(name))) {
  throw new Error('Netlify asset normalization left a mixed-case asset path');
}
console.log(`Normalized ${generated.length} Sparkle asset names to lowercase SHA-256 paths.`);
