/**
 * Which intro the site opens with. Single switch: the `data-boot` attribute on
 * <html> in index.html.
 *
 *   <html data-boot="animated">   -> code-drawn animated intro (src/boot/AnimatedLoader.tsx)
 *   <html data-boot="video">      -> the video intro (src/boot/VideoLoader.tsx)
 *   <html data-boot="cinematic">  -> the original "rescue Gwen" cinematic
 *   (attribute missing)           -> the original cinematic, so restoring the
 *                                    old index.html reverts everything
 *
 * The original cinematic code in this folder is untouched, and a copy of the
 * original index.html lives in frontend/backup/rescue-gwen-cinematic/.
 */
export type BootMode = 'animated' | 'video' | 'cinematic';

const attr = typeof document !== 'undefined' ? document.documentElement.dataset.boot : undefined;
export const BOOT_MODE: BootMode = attr === 'animated' || attr === 'video' ? attr : 'cinematic';
