export const PHONE = '(pointer: coarse) and (max-device-width: 599px), (pointer: coarse) and (max-device-height: 599px)';
export const CUTS = ['hand', 'column'] as const;
export type Cut = (typeof CUTS)[number];
