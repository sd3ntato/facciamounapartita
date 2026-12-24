import { deviceKind } from './device.ts';

export function shares(): boolean {
  return deviceKind() !== 'computer' && 'share' in navigator;
}

export async function handed(data: ShareData): Promise<boolean> {
  try {
    await navigator.share(data);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return true;
    console.error(error);
    return false;
  }
  return true;
}
