import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access/isAdmin'
import { editorialRevalidation } from '@/hooks/revalidateEditorial'

export const Publications: CollectionConfig = {
  slug: 'publications',
  admin: {
    group: 'Editorial',
    useAsTitle: 'title',
    defaultColumns: ['title', 'issueNumber', 'category', '_status', 'publicationDate'],
  },
  access: {
    create: isAdmin,
    delete: isAdmin,
    update: isAdmin,
    read: ({ req }) =>
      req.user?.collection === 'admins' || { _status: { equals: 'published' } },
  },
  hooks: editorialRevalidation('publications'),
  versions: { drafts: true },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'slug', useAsSlug: 'title' },
    { name: 'subtitle', type: 'text' },
    { name: 'description', type: 'textarea', required: true },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
      required: true,
      admin: { position: 'sidebar' },
    },
    { name: 'issueNumber', type: 'text', required: true, admin: { position: 'sidebar' } },
    { name: 'publicationDate', type: 'date', required: true, admin: { position: 'sidebar' } },
    { name: 'readingTime', type: 'number', required: true, min: 1, admin: { position: 'sidebar' } },
    { name: 'featured', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
    { name: 'cover', type: 'upload', relationTo: 'media', required: true },
    { name: 'pdf', type: 'upload', relationTo: 'media' },
    {
      name: 'contributors',
      type: 'array',
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'role', type: 'text' },
      ],
    },
    {
      name: 'pages',
      type: 'array',
      label: 'Publication pages',
      admin: {
        description: 'Upload finished page artwork, drag rows to reorder, and add accessible descriptions.',
      },
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media', required: true },
        { name: 'alt', type: 'text', required: true },
        { name: 'caption', type: 'textarea' },
        { name: 'contentsLabel', type: 'text', label: 'Table of contents label' },
      ],
    },
  ],
}
