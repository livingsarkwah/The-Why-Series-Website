import type { CollectionConfig } from 'payload'
import { isAdmin } from '@/access/isAdmin'
import { editorialRevalidation } from '@/hooks/revalidateEditorial'

export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: {
    group: 'Editorial',
    useAsTitle: 'name',
    defaultColumns: ['name', 'active', 'updatedAt'],
  },
  access: {
    create: isAdmin,
    delete: isAdmin,
    update: isAdmin,
    read: ({ req }) => req.user?.collection === 'admins' || { active: { equals: true } },
  },
  hooks: editorialRevalidation('categories', 'slug'),
  fields: [
    {
      name: '_order',
      type: 'text',
      admin: { hidden: true },
    },
    { name: 'name', type: 'text', required: true },
    { name: 'slug', type: 'slug', useAsSlug: 'name' },
    { name: 'description', type: 'textarea', required: true },
    { name: 'image', type: 'upload', relationTo: 'media' },
    { name: 'displayOrder', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'active', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
  ],
}
