const { spawnSync } = require('node:child_process');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const projectDirectory = path.resolve(__dirname, '..');
const archivePath = path.join(projectDirectory, 'submission.zip');

const excludedNames = new Set(['.git', '.vscode', 'node_modules', '.env', 'submission.zip']);

function copyFilter(sourcePath) {
  const relativePath = path.relative(projectDirectory, sourcePath);
  if (!relativePath) return true;
  const segments = relativePath.split(path.sep);
  const basename = segments.at(-1);
  if (segments.some((segment) => excludedNames.has(segment))) return false;
  if (segments[0] === 'data' && (basename.endsWith('.tmp') || basename.includes('.local'))) {
    return false;
  }
  return true;
}

async function main() {
  const stagingDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'wt2-a2-bundle-'));

  try {
    const entries = await fs.readdir(projectDirectory);
    for (const entry of entries) {
      const sourcePath = path.join(projectDirectory, entry);
      if (!copyFilter(sourcePath)) continue;
      await fs.cp(sourcePath, path.join(stagingDirectory, entry), {
        recursive: true,
        filter: copyFilter,
      });
    }

    await fs.rm(archivePath, { force: true });

    const result = spawnSync('tar.exe', ['-a', '-c', '-f', archivePath, '-C', stagingDirectory, '.'], {
      cwd: stagingDirectory,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    });

    if (result.error || result.status !== 0) {
      throw result.error || new Error(`Could not create submission.zip (exit ${result.status})`);
    }

    console.log(`Created ${archivePath} without node_modules or .git.`);
  } finally {
    await fs.rm(stagingDirectory, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
