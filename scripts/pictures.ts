import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PHONE } from '../src/phone.ts';

const CARD = /<img src="\/cards\/([^"/]+)"[^>]*>/gu;

export function withPhoneCards(html: string): string {
  return html.replace(CARD, (image, file: string) => `<picture><source media="${PHONE}" srcset="/cards/hand/${file}">${image}</picture>`);
}

export async function writePictures(root: string): Promise<void> {
  const pages = (await readdir(root, { recursive: true })).filter(file => file.endsWith('.html'));
  await Promise.all(pages.map(async file => {
    const page = join(root, file);
    const html = await readFile(page, 'utf8');
    const pictured = withPhoneCards(html);
    if (pictured !== html) await writeFile(page, pictured);
  }));
}
