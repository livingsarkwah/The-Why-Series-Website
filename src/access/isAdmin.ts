import type { Access, FieldAccess } from 'payload'

export const isAdmin: Access = ({ req }) => req.user?.collection === 'admins'

export const isAdminField: FieldAccess = ({ req }) => req.user?.collection === 'admins'
