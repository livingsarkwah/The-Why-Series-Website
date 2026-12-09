import type { CollectionConfig } from 'payload'
import { isAdmin, isAdminField } from '@/access/isAdmin'

export const References: CollectionConfig = {
  slug: 'references',
  admin: {
    group: 'Editorial',
    useAsTitle: 'title',
    defaultColumns: ['title', 'sourceType', 'publication', 'updatedAt'],
  },
  access: { create: isAdmin, delete: isAdmin, read: isAdmin, update: isAdmin },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'authorOrInstitution', type: 'text' },
    {
      name: 'sourceType',
      type: 'select',
      required: true,
      options: ['book', 'journal', 'website', 'manuscript', 'other'],
      admin: { position: 'sidebar' },
    },
    { name: 'bookOrPublicationTitle', type: 'text' },
    { name: 'chapter', type: 'text' },
    { name: 'page', type: 'text' },
    { name: 'volume', type: 'text' },
    { name: 'url', type: 'text' },
    {
      name: 'publication',
      type: 'relationship',
      relationTo: 'publications',
      required: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'editorialNotes',
      type: 'textarea',
      access: { read: isAdminField, create: isAdminField, update: isAdminField },
    },
  ],
}
