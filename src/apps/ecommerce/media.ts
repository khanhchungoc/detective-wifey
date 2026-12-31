import { collectStrings } from '../../shared/data/collectStrings';
import shopAvatarSheet from './assets/shopoo-shop-avatar-sheet.webp';
import { productArtworkUrl } from './components/ProductArtwork';
import { resolveMarketplaceData } from './marketplaceContent';

/** Pictures that this level's shop shows. */
export function ecommerceMedia(payload: unknown): Array<string | undefined> {
  const data = resolveMarketplaceData(payload);
  if (!data) return [];
  return [shopAvatarSheet, ...collectStrings(data, ['artwork']).map(productArtworkUrl), ...collectStrings(data, ['thumbnailUrl'])];
}
