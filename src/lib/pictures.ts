import type { Picture } from '@/components/Editorial'

const museum = 'Cleveland Museum of Art, open access'

/**
 * Site pictures. The first three are temporary placeholders; replace the files
 * in public/images/ and update the alt text here. The rest are public-domain
 * (CC0) works from the Cleveland Museum of Art.
 */
export const pictures = {
  courtyard: { src: '/images/hero-courtyard.png', alt: 'A figure crosses a quiet courtyard as low sun falls through its arches', position: '72% 60%' },
  manuscript: { src: '/images/manuscript-study.png', alt: 'An open historical manuscript beside contemporary research notes', position: '40% 50%' },
  notes: { src: '/images/manuscript-study.png', alt: 'Handwritten research notes beside a magnifying glass', position: '100% 50%' },
  prayer: { src: '/images/prayer-detail.png', alt: 'A worshipper seated during prayer in soft window light', position: '50% 60%' },
  tiles: { src: '/images/collection/tiles.jpg', alt: 'Four glazed tiles with blue, green and red carnations and tulips', credit: `Wall tiles, Iznik, 1600s. ${museum}` },
  rug: { src: '/images/collection/prayer-rug.jpg', alt: 'A woven prayer rug with a latticed arch and a red border', credit: `Prayer rug, Daghestan, 1800s. ${museum}` },
  binding: { src: '/images/collection/binding.jpg', alt: 'A dark leather binding stamped with a gold medallion', credit: `Bookbinding for a Qur’an, Istanbul, 1460–1500. ${museum}` },
  mihrab: { src: '/images/collection/mihrab.jpg', alt: 'A prayer niche covered in blue and white mosaic tilework', credit: `Prayer niche, Isfahan. ${museum}` },
  cordoba: { src: '/images/collection/cordoba.jpg', alt: 'An engraving of layered arches inside the Mosque of Córdoba', credit: `The Mosque, Córdoba, 1800s. ${museum}` },
  spandrel: { src: '/images/collection/spandrel.jpg', alt: 'A curved tile panel painted with red and blue flowers', position: '0% 8%', credit: `Tile spandrel, Iznik, about 1570. ${museum}` },
} satisfies Record<string, Picture>

const byCategory: [string, Picture][] = [
  ['worship', pictures.rug],
  ['faith', pictures.mihrab],
  ['identity', pictures.prayer],
  ['social', pictures.courtyard],
  ['lifestyle', pictures.tiles],
  ['value', pictures.spandrel],
  ['contemporary', pictures.notes],
  ['aqeedah', pictures.binding],
  ['history', pictures.cordoba],
]

export function categoryPicture(name: string | undefined): Picture {
  const key = name?.toLowerCase() ?? ''
  return byCategory.find(([word]) => key.includes(word))?.[1] ?? pictures.spandrel
}
