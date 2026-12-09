import type { CollectionConfig } from 'payload'
import { isAdmin, isAdminField } from '@/access/isAdmin'

export const QuestionSubmissions: CollectionConfig = {
  slug: 'question-submissions',
  admin: {
    group: 'Inbox',
    useAsTitle: 'question',
    defaultColumns: ['question', 'status', 'createdAt'],
  },
  access: {
    create: () => true,
    delete: isAdmin,
    read: isAdmin,
    update: isAdmin,
  },
  fields: [
    { name: 'question', type: 'textarea', required: true, maxLength: 500 },
    { name: 'context', type: 'textarea', maxLength: 2000 },
    { name: 'name', type: 'text', maxLength: 120 },
    { name: 'email', type: 'email' },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'pending',
      access: { create: isAdminField, update: isAdminField },
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Under Review', value: 'under-review' },
        { label: 'Accepted', value: 'accepted' },
        { label: 'Rejected', value: 'rejected' },
        { label: 'Converted to Question', value: 'converted' },
        { label: 'Archived', value: 'archived' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'editorialNotes',
      type: 'textarea',
      access: { create: isAdminField, read: isAdminField, update: isAdminField },
    },
    {
      name: 'convertedQuestion',
      type: 'relationship',
      relationTo: 'questions',
      access: { create: isAdminField, read: isAdminField, update: isAdminField },
      admin: { position: 'sidebar' },
    },
  ],
}
