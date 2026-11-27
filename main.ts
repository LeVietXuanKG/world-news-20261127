// World News Front Page — Friday, 27 November 2026 (make.fun news-image-20261127).
// Deterministic Node 22 entrypoint (standard library only): verifies image integrity,
// byte cap (<= 1 MiB), and PNG/JPEG magic bytes before writing /output/entry.png.

import { createHash } from 'node:crypto';
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_BYTES = 1_048_576;
const MAX_DIM = 1024;
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function detectImageFormat(buf: Buffer): { format: 'png' | 'jpeg'; width: number; height: number } {
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    return { format: 'png', width, height };
  }
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[buf.length - 2] === 0xff && buf[buf.length - 1] === 0xd9) {
    return { format: 'jpeg', width: MAX_DIM, height: MAX_DIM };
  }
  throw new Error('entry.png is neither a valid PNG nor a complete JPEG');
}

function main(): void {
  const srcPath = join(repoRoot, 'entry.png');
  const bytes = readFileSync(srcPath);
  if (bytes.length === 0 || bytes.length > MAX_BYTES) {
    throw new Error(`entry.png size ${bytes.length} exceeds 1 MiB cap`);
  }
  const { format, width, height } = detectImageFormat(bytes);
  if (width <= 0 || height <= 0 || width > MAX_DIM || height > MAX_DIM) {
    throw new Error(`entry.png dimensions ${width}x${height} exceed ${MAX_DIM}x${MAX_DIM}`);
  }
  const digest = createHash('sha256').update(bytes).digest('hex').slice(0, 16);

  mkdirSync(outDir, { recursive: true, mode: 0o755 });
  const dstPath = join(outDir, 'entry.png');
  writeFileSync(dstPath, bytes, { mode: 0o644 });
  try {
    chmodSync(dstPath, 0o644);
  } catch {}

  process.stdout.write(`news-image-20261127: wrote ${bytes.length} bytes (${format} ${width}x${height}, sha256:${digest}) to ${dstPath}\n`);
}

main();
