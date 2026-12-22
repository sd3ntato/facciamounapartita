import { tableCode } from './link.ts';

const code = tableCode();
if (code !== null) location.replace(`/scala40#${code}`);
