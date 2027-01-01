import laptopReflection from './assets/l0-photo-laptop-reflection.webp';

// Case data selects bundled media; external URLs are never loaded from messages.
const images: Record<string, string> = { 'l0-photo-laptop-reflection': laptopReflection };

export const attachmentImage = (asset?: string): string | undefined => (asset ? images[asset] : undefined);
