export type BootMode = 'none' | 'animated' | 'cinematic';

const attr = typeof document !== 'undefined' ? document.documentElement.dataset.boot : undefined;
export const BOOT_MODE: BootMode = attr === 'none' || attr === 'animated' ? attr : 'cinematic';
