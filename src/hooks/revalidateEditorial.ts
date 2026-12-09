import { revalidateTag } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

export function editorialRevalidation(listTag: string, slugField = 'slug') {
  const afterChange: CollectionAfterChangeHook = ({ doc, previousDoc }) => {
    revalidateTag(listTag, 'max')
    const currentSlug = doc?.[slugField]
    const previousSlug = previousDoc?.[slugField]
    if (currentSlug) revalidateTag(`${listTag}:${currentSlug}`, 'max')
    if (previousSlug && previousSlug !== currentSlug) {
      revalidateTag(`${listTag}:${previousSlug}`, 'max')
    }
    return doc
  }

  const afterDelete: CollectionAfterDeleteHook = ({ doc }) => {
    revalidateTag(listTag, 'max')
    if (doc?.[slugField]) revalidateTag(`${listTag}:${doc[slugField]}`, 'max')
    return doc
  }

  return { afterChange: [afterChange], afterDelete: [afterDelete] }
}
