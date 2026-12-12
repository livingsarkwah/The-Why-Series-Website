import type { Json } from '@/lib/supabase/database.types'

export type PublicationBlockField = {
  name: string
  label: string
  kind?: 'text' | 'textarea' | 'select'
  rows?: number
  hint?: string
  options?: readonly { value: string; label: string }[]
}

type PublicationBlockDefinition = {
  type: string
  label: string
  fields: readonly PublicationBlockField[]
}

export const publicationBlockDefinitions = [
  {
    type: 'Introduction',
    label: 'Introduction',
    fields: [{ name: 'text', label: 'Introduction text', kind: 'textarea', rows: 6 }],
  },
  {
    type: 'Standard text',
    label: 'Standard text',
    fields: [
      { name: 'title', label: 'Section title' },
      { name: 'text', label: 'Text', kind: 'textarea', rows: 7 },
    ],
  },
  {
    type: 'Section heading',
    label: 'Section heading',
    fields: [{ name: 'title', label: 'Heading' }],
  },
  {
    type: 'Quranic verse',
    label: 'Quranic verse',
    fields: [
      { name: 'title', label: 'Verse label (optional)' },
      { name: 'arabic', label: 'Arabic text', kind: 'textarea', rows: 4 },
      { name: 'text', label: 'Translation', kind: 'textarea', rows: 5 },
      { name: 'source', label: 'Surah and verse reference' },
    ],
  },
  {
    type: 'Hadith',
    label: 'Hadith',
    fields: [
      { name: 'title', label: 'Hadith label (optional)' },
      { name: 'arabic', label: 'Arabic text (optional)', kind: 'textarea', rows: 4 },
      { name: 'text', label: 'Translation or text', kind: 'textarea', rows: 5 },
      { name: 'source', label: 'Collection and reference' },
    ],
  },
  {
    type: 'Scholarly quote',
    label: 'Scholarly quote',
    fields: [
      { name: 'title', label: 'Quote label (optional)' },
      { name: 'text', label: 'Quote', kind: 'textarea', rows: 5 },
      { name: 'source', label: 'Scholar and source' },
      {
        name: 'verification_status',
        label: 'Verification status',
        kind: 'select',
        options: [
          { value: 'unverified', label: 'Unverified (hidden from readers)' },
          { value: 'verified', label: 'Verified (visible to readers)' },
        ],
      },
    ],
  },
  {
    type: 'Explanatory quote',
    label: 'Explanatory quote',
    fields: [
      { name: 'title', label: 'Quote label (optional)' },
      { name: 'text', label: 'Quote', kind: 'textarea', rows: 5 },
      { name: 'source', label: 'Source (optional)' },
    ],
  },
  {
    type: 'Explanatory note',
    label: 'Explanatory note',
    fields: [
      { name: 'title', label: 'Note heading' },
      { name: 'text', label: 'Note', kind: 'textarea', rows: 5 },
    ],
  },
  {
    type: 'Pull quote',
    label: 'Pull quote',
    fields: [
      { name: 'text', label: 'Quote', kind: 'textarea', rows: 4 },
      { name: 'source', label: 'Source (optional)' },
    ],
  },
  {
    type: 'Image',
    label: 'Image',
    fields: [
      {
        name: 'url',
        label: 'Image URL or site path',
        hint: 'Use a site-relative path or an HTTPS URL.',
      },
      { name: 'alt', label: 'Alternative text' },
      { name: 'title', label: 'Caption title (optional)' },
      { name: 'text', label: 'Caption (optional)', kind: 'textarea', rows: 3 },
    ],
  },
  {
    type: 'Conclusion',
    label: 'Conclusion',
    fields: [
      { name: 'title', label: 'Conclusion heading (optional)' },
      { name: 'text', label: 'Conclusion text', kind: 'textarea', rows: 6 },
    ],
  },
  {
    type: 'Bibliography',
    label: 'Bibliography',
    fields: [
      { name: 'title', label: 'Heading (optional)' },
      { name: 'text', label: 'References', kind: 'textarea', rows: 7 },
    ],
  },
  {
    type: 'Timeline',
    label: 'Timeline',
    fields: [
      { name: 'title', label: 'Timeline heading (optional)' },
      {
        name: 'text',
        label: 'Events',
        kind: 'textarea',
        rows: 7,
        hint: 'Add one event per line. Separate the date and description with an em dash (—).',
      },
    ],
  },
  {
    type: 'Key takeaways',
    label: 'Key takeaways',
    fields: [
      { name: 'title', label: 'Heading (optional)' },
      {
        name: 'text',
        label: 'Takeaways',
        kind: 'textarea',
        rows: 6,
        hint: 'Add one takeaway per line. Optionally separate a short label with a colon.',
      },
    ],
  },
  {
    type: 'Related content',
    label: 'Related content',
    fields: [
      { name: 'title', label: 'Heading (optional)' },
      { name: 'text', label: 'Items', kind: 'textarea', rows: 5 },
    ],
  },
] as const satisfies readonly PublicationBlockDefinition[]

export type PublicationBlockType = (typeof publicationBlockDefinitions)[number]['type']

export type PublicationContentBlock = {
  type: PublicationBlockType
  [field: string]: string | undefined
}

const publicationBlockTypes = new Set<string>(
  publicationBlockDefinitions.map((definition) => definition.type),
)

export function isPublicationBlockType(value: unknown): value is PublicationBlockType {
  return typeof value === 'string' && publicationBlockTypes.has(value)
}

function isJsonObject(value: Json): value is { [key: string]: Json | undefined } {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isPublicationContentBlock(value: Json): value is PublicationContentBlock {
  if (!isJsonObject(value) || !isPublicationBlockType(value.type)) return false

  const definition = publicationBlockDefinitions.find((item) => item.type === value.type)
  if (!definition) return false

  const allowedFields = new Set(['type', ...definition.fields.map((field) => field.name)])
  const allFieldsAreStrings = Object.entries(value).every(
    ([field, fieldValue]) => allowedFields.has(field) && typeof fieldValue === 'string',
  )
  if (!allFieldsAreStrings) return false

  return (
    value.type !== 'Scholarly quote' ||
    value.verification_status === 'verified' ||
    value.verification_status === 'unverified'
  )
}
