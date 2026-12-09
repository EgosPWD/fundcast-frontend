// This project has no @types/node: declare just the fs calls the test uses.
interface DirEntry {
  name: string;
  isDirectory(): boolean;
}
interface Fs {
  readdirSync(path: string, options: { withFileTypes: true }): DirEntry[];
  readFileSync(path: string, encoding: 'utf8'): string;
}
const fs = jest.requireActual<Fs>('fs');
const SRC = `${jest.requireActual<{ cwd(): string }>('process').cwd()}/src`;

function webFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return webFiles(path);
    return /\.web\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

// On web, Metro resolves './x' from x.web.tsx back to x.web.tsx itself, so a value imported
// that way is undefined at runtime. Jest runs the native resolution and never sees it.
// Type-only imports are erased and therefore safe.
it.each(webFiles(SRC))('%s does not import values from its own module name', (path) => {
  const own = (path.split('/').pop() ?? '').replace(/\.web\.tsx?$/, '');
  const valueImport = new RegExp(String.raw`^import\s+(?!type\b)[^;]*from\s+'\./${own}';`, 'm');

  expect(fs.readFileSync(path, 'utf8')).not.toMatch(valueImport);
});
