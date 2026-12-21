import { readFileSync } from 'node:fs';
import { glob } from 'glob';
import matter from 'gray-matter';

const files = await glob('**/*.md', { cwd: './docs' });

const entries = files.sort().map((fileName) => {
  const filePath = `docs/${fileName}`;
  const { data } = matter(readFileSync(`./${filePath}`, 'utf-8'));
  const description =
    typeof data.description === 'string' ? data.description : 'MISSING';
  return `${filePath}\n  ${description}`;
});

console.log(['Documentation index', '', ...entries].join('\n'));
