'use client'

import type { ReactNode } from 'react'
import { useState } from 'react'
import { useFormStatus } from 'react-dom'
import { createBrowserSupabaseClient } from '@/lib/supabase/client'
import { cleanupPublicationUploads, createPublicationUploadUrl, savePublication } from './actions'

const maxUploadBytes = 24 * 1024 * 1024

type UploadField = {
  field: 'cover_file' | 'pdf_file'
  kind: 'image' | 'pdf'
  acceptedTypes: string[]
}

const uploadFields: UploadField[] = [
  {
    field: 'cover_file',
    kind: 'image',
    acceptedTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
  { field: 'pdf_file', kind: 'pdf', acceptedTypes: ['application/pdf'] },
]

function PublicationSubmitButton({ children }: { children: ReactNode }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" className="button lime" disabled={pending}>
      {pending ? 'Saving…' : children}
    </button>
  )
}

export { PublicationSubmitButton }

export function PublicationForm({ children }: { children: ReactNode }) {
  const [uploadError, setUploadError] = useState('')

  async function submitPublication(formData: FormData) {
    setUploadError('')
    const files = uploadFields.flatMap((uploadField) => {
      const value = formData.get(uploadField.field)
      if (!(value instanceof File) || value.size === 0) return []
      return [{ ...uploadField, file: value }]
    })

    if (files.some((item) => item.file.size > maxUploadBytes)) {
      setUploadError('Each file must be 24 MB or smaller.')
      return
    }
    if (files.reduce((total, item) => total + item.file.size, 0) > maxUploadBytes) {
      setUploadError('The combined cover and PDF size must be 24 MB or smaller.')
      return
    }
    if (files.some((item) => !item.acceptedTypes.includes(item.file.type))) {
      setUploadError('Choose an image (JPEG, PNG, WebP) or a PDF of the correct type.')
      return
    }

    const uploadedPaths: string[] = []
    try {
      if (files.length) {
        const supabase = createBrowserSupabaseClient()
        for (const item of files) {
          const prepared = await createPublicationUploadUrl({
            kind: item.kind,
            filename: item.file.name,
            contentType: item.file.type,
            size: item.file.size,
          })
          if ('error' in prepared) {
            throw new Error(`Could not prepare ${item.field} upload: ${prepared.error}`)
          }

          uploadedPaths.push(prepared.path)
          const { error } = await supabase.storage
            .from('publication-files')
            .uploadToSignedUrl(prepared.path, prepared.token, item.file, {
              contentType: item.file.type,
            })
          if (error) throw new Error(`Could not upload ${item.field}: ${error.message}`)

          formData.set(`${item.field}_path`, prepared.path)
          formData.set(`${item.field}_size`, String(item.file.size))
        }
      }
    } catch (error) {
      console.error('Publication file upload failed:', error)
      if (uploadedPaths.length) {
        try {
          await cleanupPublicationUploads(uploadedPaths)
        } catch (cleanupError) {
          console.error('Could not clean up failed publication uploads:', cleanupError)
        }
      }
      setUploadError('A publication file could not be uploaded. Please try again.')
      return
    }

    for (const item of uploadFields) formData.delete(item.field)
    await savePublication(formData)
  }

  return (
    <form action={submitPublication} className="editor-form-grid">
      {children}
      {uploadError && (
        <p className="form-status error" role="alert">
          {uploadError}
        </p>
      )}
    </form>
  )
}
