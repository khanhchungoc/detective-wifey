import familyMeal from './family-meal.webp';
import laptopReflection from './l0-photo-laptop-reflection.webp';
import footballBoots from './football-boots.webp';
import officeServerClip from './office-server-clip.mp4';
import officeThumb from './office-thumb.webp';

// Case data selects bundled media; external URLs are never loaded from messages.
const images: Record<string, string> = {
  'family-meal': familyMeal,
  'l0-photo-laptop-reflection': laptopReflection,
  'football-boots': footballBoots,
  'office-thumb': officeThumb,
};
const videos: Record<string, string> = {
  'office-server-clip': officeServerClip,
};

export const chatImage = (asset?: string): string | undefined => (asset ? images[asset] : undefined);
export const chatVideo = (asset?: string): string | undefined => (asset ? videos[asset] : undefined);
export const chatVideoThumb = (asset?: string): string | undefined => (asset ? images[asset] : officeThumb);
