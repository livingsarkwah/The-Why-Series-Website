import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access/isAdmin'
import { editorialRevalidation } from '@/hooks/revalidateEditorial'

export const Questions: CollectionConfig = {
  slug: 'questions',
  admin: {
    group: 'Editorial',
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'publicVisibility', 'featured', '_status'],
  },
  access: {
    create: isAdmin,
    delete: isAdmin,
    update: isAdmin,
    read: ({ req }) =>
      req.user?.collection === 'admins' || {
        _status: { equals: 'published' },
        publicVisibility: { equals: true },
      },
  },
  hooks: editorialRevalidation('questions'),
  versions: { drafts: true },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'slug', useAsSlug: 'title' },
    { name: 'introduction', type: 'textarea', required: true },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
      required: true,
      admin: { position: 'sidebar' },
    },
    { name: 'publicVisibility', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
    { name: 'featured', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
    {
      name: 'relatedPublication',
      type: 'relationship',
      relationTo: 'publications',
      admin: { position: 'sidebar' },
    },
    {
      name: 'originSubmission',
      type: 'relationship',
      relationTo: 'question-submissions',
      admin: { position: 'sidebar', description: 'Preserves traceability to the original visitor submission.' },
    },
  ],
}
