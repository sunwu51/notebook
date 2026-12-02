import { createWriteStream } from 'node:fs';
import { copyFile, mkdir, rename, rm, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const version = require('unkernel/package.json').version;
const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
const playgroundDir = join(publicDir, 'playground');
const distroDir = join(publicDir, 'distros', version);

await mkdir(playgroundDir, { recursive: true });
await copyFile(require.resolve('unkernel-linux-react/vm-sw.js'), join(playgroundDir, 'vm-sw.js'));

if (!process.env.NEXT_PUBLIC_UNKERNEL_DISTRO_BASE_URL) {
  await mkdir(distroDir, { recursive: true });
  const image = join(distroDir, 'alpine.erofs');
  if (!(await stat(image).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }))) {
    const temporaryImage = `${image}.${process.pid}.tmp`;
    try {
      const url = `https://github.com/pithings/unkernel/releases/download/v${version}/alpine.erofs`;
      const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (!response.ok) throw new Error(`Alpine image download failed (HTTP ${response.status})`);
      await pipeline(Readable.fromWeb(response.body), createWriteStream(temporaryImage));
      await rename(temporaryImage, image);
    } finally {
      await rm(temporaryImage, { force: true });
    }
  }
}
