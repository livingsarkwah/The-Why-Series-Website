'use client'

import { useState } from 'react'

export function CopyPublicationText({ text }: { text: string }) {
  const [status, setStatus] = useState('')

  async function copyText() {
    if (!navigator.clipboard?.writeText) {
      setStatus('Copy is unavailable in this browser.')
      return
    }

    try {
      await navigator.clipboard.writeText(text)
      setStatus('Copied to clipboard.')
    } catch (error) {
      console.error('Could not copy publication text:', error)
      setStatus('Copy failed. Select and copy the text instead.')
    }
  }

  return (
    <div className="publication-copy-action">
      <button type="button" onClick={copyText}>
        Copy
      </button>
      <span aria-live="polite">{status}</span>
    </div>
  )
}
