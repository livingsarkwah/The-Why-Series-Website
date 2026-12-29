import type { Picture } from '@/components/Editorial'

const museum = 'Cleveland Museum of Art, open access'

/**
 * Site pictures. Each one fills its frame and is cropped to it.
 * - `position` ("across down", 0% to 100%) picks the part that stays in view:
 *   0% keeps the left or top edge, 100% the right or bottom edge.
 * - `mobilePosition` replaces it on narrow screens in the large page pictures.
 * - `logo` shows a logo whole, without cropping or photo effects.
 * - `credit` is optional and shows as a caption under the picture.
 */
export const pictures = {
  // Page openings, in public/images/pages/
  about: { src: '/images/pages/about.webp', alt: 'A green book with gold floral borders and calligraphy on a green wooden table, beside engraved brass vessels', position: '100% 50%' },
  contact: { src: '/images/pages/contact.webp', alt: 'A black looped line emblem shaped like a seated figure on a pale grey background', position: '50% 50%' },
  explore: { src: '/images/pages/explore.webp', alt: 'Crumpled sheets of white paper, each printed with a black question mark', position: '0% 50%', mobilePosition: '100% 50%' },
  publications: { src: '/images/pages/publications.webp', alt: 'Library shelves filled with rows of old leather and cloth-bound books', position: '50% 20%' },

  // Categories, in public/images/categories/
  worship: { src: '/images/categories/worship.webp', alt: 'Rows of worshippers in prostration behind an imam on a prayer rug, seen from above', position: '50% 90%' },
  faith: { src: '/images/categories/faith.webp', alt: 'A person bowed in prayer on a red carpet under beams of golden light from a high window', position: '50% 75%' },
  identity: { src: '/images/categories/identity.webp', alt: 'A person in white seated on a patterned prayer rug, holding prayer beads', position: '50% 45%' },
  socialInteractions: { src: '/images/categories/social-interactions.webp', alt: 'Men seated in a circle in a mosque with open books on stands, listening to an older teacher', position: '50% 85%' },
  lifestyle: { src: '/images/categories/lifestyle.webp', alt: 'A tall carved stone archway seen from below against a pale sky', position: '50% 70%' },
  values: { src: '/images/categories/values.webp', alt: 'A white chess pawn facing a round mirror that reflects a king', position: '50% 65%' },
  contemporaryQuestions: { src: '/images/categories/contemporary-questions.webp', alt: 'Sunlight through five arched lattice windows, casting patterns across a floor', position: '50% 50%' },
  aqeedah: { src: '/images/categories/aqeedah.webp', alt: 'One person walking apart from a group on pale winding tracks, below the word Haqq and lines about carrying, speaking and walking with the truth', position: '50% 100%' },
  islamicHistory: { src: '/images/categories/islamic-history.webp', alt: 'Light from arched lattice windows falling across a plain plastered hall with a potted olive plant', position: '50% 30%' },

  // Temporary placeholders, in public/images/
  courtyard: { src: '/images/hero-courtyard.png', alt: 'A figure crosses a quiet courtyard as low sun falls through its arches', position: '72% 60%' },
  manuscript: { src: '/images/manuscript-study.png', alt: 'An open historical manuscript beside contemporary research notes', position: '40% 50%' },
  notes: { src: '/images/manuscript-study.png', alt: 'Handwritten research notes beside a magnifying glass', position: '100% 50%' },
  prayer: { src: '/images/prayer-detail.png', alt: 'A worshipper seated during prayer in soft window light', position: '50% 60%' },

  // The secondary logo, shown whole on brand green
  bookLogo: { src: '/brand/logos/book-logo-paper.svg', alt: 'The Why Series book logo', logo: true },

  // Public-domain (CC0) works from the Cleveland Museum of Art
  rug: { src: '/images/collection/prayer-rug.jpg', alt: 'A woven prayer rug with a latticed arch and a red border', credit: `Prayer rug, Daghestan, 1800s. ${museum}` },
  binding: { src: '/images/collection/binding.jpg', alt: 'A dark leather binding stamped with a gold medallion', credit: `Bookbinding for a Qur’an, Istanbul, 1460–1500. ${museum}` },
  mihrab: { src: '/images/collection/mihrab.jpg', alt: 'A prayer niche covered in blue and white mosaic tilework', credit: `Prayer niche, Isfahan. ${museum}` },
  cordoba: { src: '/images/collection/cordoba.jpg', alt: 'An engraving of layered arches inside the Mosque of Córdoba', credit: `The Mosque, Córdoba, 1800s. ${museum}` },
  spandrel: { src: '/images/collection/spandrel.jpg', alt: 'A curved tile panel painted with red and blue flowers', position: '0% 8%', credit: `Tile spandrel, Iznik, about 1570. ${museum}` },
} satisfies Record<string, Picture>

const byCategory: [string, Picture][] = [
  ['worship', pictures.worship],
  ['faith', pictures.faith],
  ['identity', pictures.identity],
  ['social', pictures.socialInteractions],
  ['lifestyle', pictures.lifestyle],
  ['value', pictures.values],
  ['contemporary', pictures.contemporaryQuestions],
  ['aqeedah', pictures.aqeedah],
  ['history', pictures.islamicHistory],
]

export function categoryPicture(name: string | undefined): Picture {
  const key = name?.toLowerCase() ?? ''
  return byCategory.find(([word]) => key.includes(word))?.[1] ?? pictures.spandrel
}
