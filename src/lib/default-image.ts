import type { SyntheticEvent } from 'react';

export const DEFAULT_ASSET_IMAGE = '/images/default-asset.svg';

/**
 * Fallback handler for broken or missing asset/document images.
 * Replaces the failing image source once with the local default placeholder SVG.
 */
export function handleAssetImageError(event: SyntheticEvent<HTMLImageElement>) {
  const img = event.currentTarget;
  if (img.dataset.fallbackApplied === '1') return;
  img.dataset.fallbackApplied = '1';
  img.src = DEFAULT_ASSET_IMAGE;
}
