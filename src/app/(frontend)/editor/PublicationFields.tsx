'use client'

import { useId, useRef, useState } from 'react'
import type { Json } from '@/lib/supabase/database.types'
import {
  isPublicationContentBlock,
  isPublicationBlockType,
  publicationBlockDefinitions,
  type PublicationBlockType,
  type PublicationBlockField,
  type PublicationContentBlock,
} from '@/lib/publication-content'

type BlockEntry = { id: string; block: PublicationContentBlock }
type Contributor = { id: string; name: string; role: string }

function initialBlocks(value: Json): BlockEntry[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item, index) =>
    isPublicationContentBlock(item) ? [{ id: `initial-${index}`, block: { ...item } }] : [],
  )
}

function initialContributors(value: Json): Contributor[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item, index) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) return []
    if (typeof item.name !== 'string' || !item.name.trim()) return []
    return [
      {
        id: `initial-${index}`,
        name: item.name,
        role: typeof item.role === 'string' ? item.role : '',
      },
    ]
  })
}

function createBlock(type: PublicationBlockType): PublicationContentBlock {
  const definition = publicationBlockDefinitions.find((item) => item.type === type)
  if (!definition) throw new Error(`Unknown publication block type: ${type}`)

  const fields: Record<string, string> = {}
  const definitionFields: readonly PublicationBlockField[] = definition.fields
  for (const field of definitionFields) {
    fields[field.name] = field.options?.[0]?.value ?? ''
  }
  return { type, ...fields }
}

export function PublicationFields({
  content,
  contributors,
}: {
  content: Json
  contributors: Json
}) {
  const [blocks, setBlocks] = useState(() => initialBlocks(content))
  const [contributorRows, setContributorRows] = useState(() => initialContributors(contributors))
  const [newBlockType, setNewBlockType] = useState<PublicationBlockType>('Introduction')
  const nextBlockId = useRef(blocks.length)
  const nextContributorId = useRef(contributorRows.length)
  const idPrefix = useId()

  const contentHeadingId = `${idPrefix}-publication-content-heading`
  const contributorsHeadingId = `${idPrefix}-contributors-heading`

  function updateBlockField(index: number, field: string, value: string) {
    setBlocks((current) =>
      current.map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, block: { ...entry.block, [field]: value } } : entry,
      ),
    )
  }

  function moveBlock(index: number, direction: -1 | 1) {
    setBlocks((current) => {
      const destination = index + direction
      if (destination < 0 || destination >= current.length) return current
      const updated = [...current]
      const [moved] = updated.splice(index, 1)
      if (!moved) return current
      updated.splice(destination, 0, moved)
      return updated
    })
  }

  function updateContributor(index: number, field: 'name' | 'role', value: string) {
    setContributorRows((current) =>
      current.map((contributor, rowIndex) =>
        rowIndex === index ? { ...contributor, [field]: value } : contributor,
      ),
    )
  }

  const contributorsJson = contributorRows
    .filter((contributor) => contributor.name.trim())
    .map((contributor) => ({
      name: contributor.name.trim(),
      role: contributor.role.trim() || null,
    }))

  return (
    <>
      <input
        type="hidden"
        name="content"
        value={JSON.stringify(blocks.map((entry) => entry.block))}
      />
      <input type="hidden" name="contributors" value={JSON.stringify(contributorsJson)} />

      <section className="publication-fields-editor" aria-labelledby={contentHeadingId}>
        <div className="publication-fields-heading">
          <div>
            <h3 id={contentHeadingId}>Publication content</h3>
            <p className="editor-muted">
              Build the reader in order. Add sections, then use the arrows to arrange them.
            </p>
          </div>
          <div className="publication-block-add">
            <label className="editor-field">
              <span>Block type</span>
              <select
                value={newBlockType}
                onChange={(event) => {
                  if (isPublicationBlockType(event.target.value)) {
                    setNewBlockType(event.target.value)
                  }
                }}
              >
                {publicationBlockDefinitions.map((definition) => (
                  <option value={definition.type} key={definition.type}>
                    {definition.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="button lime"
              onClick={() => {
                const definition = createBlock(newBlockType)
                setBlocks((current) => [
                  ...current,
                  { id: `new-${nextBlockId.current++}`, block: definition },
                ])
              }}
            >
              Add block
            </button>
          </div>
        </div>

        {blocks.length === 0 ? (
          <p className="publication-editor-empty">
            No content blocks yet. Choose a block type above to start writing.
          </p>
        ) : (
          <ol className="publication-block-list">
            {blocks.map((entry, index) => {
              const definition = publicationBlockDefinitions.find(
                (item) => item.type === entry.block.type,
              )
              if (!definition) return null
              const definitionFields: readonly PublicationBlockField[] = definition.fields

              return (
                <li key={entry.id}>
                  <fieldset className="publication-block-editor">
                    <legend>
                      {index + 1}. {definition.label}
                    </legend>
                    <div className="publication-block-actions">
                      <button
                        type="button"
                        onClick={() => moveBlock(index, -1)}
                        disabled={index === 0}
                        aria-label={`Move ${definition.label} block up`}
                      >
                        Move up
                      </button>
                      <button
                        type="button"
                        onClick={() => moveBlock(index, 1)}
                        disabled={index === blocks.length - 1}
                        aria-label={`Move ${definition.label} block down`}
                      >
                        Move down
                      </button>
                      <button
                        type="button"
                        className="remove"
                        onClick={() =>
                          setBlocks((current) => current.filter((item) => item.id !== entry.id))
                        }
                        aria-label={`Remove ${definition.label} block`}
                      >
                        Remove
                      </button>
                    </div>
                    <div className="publication-block-fields">
                      {definitionFields.map((field) => {
                        const fieldId = `${idPrefix}-${entry.id}-${field.name}`
                        const value = entry.block[field.name] ?? ''
                        return (
                          <label className="editor-field" htmlFor={fieldId} key={field.name}>
                            <span>{field.label}</span>
                            {field.kind === 'select' ? (
                              <select
                                id={fieldId}
                                value={value}
                                onChange={(event) =>
                                  updateBlockField(index, field.name, event.target.value)
                                }
                              >
                                {field.options?.map((option) => (
                                  <option value={option.value} key={option.value}>
                                    {option.label}
                                  </option>
                                ))}
                              </select>
                            ) : field.kind === 'textarea' ? (
                              <textarea
                                id={fieldId}
                                value={value}
                                rows={field.rows ?? 4}
                                onChange={(event) =>
                                  updateBlockField(index, field.name, event.target.value)
                                }
                              />
                            ) : (
                              <input
                                id={fieldId}
                                type="text"
                                value={value}
                                onChange={(event) =>
                                  updateBlockField(index, field.name, event.target.value)
                                }
                              />
                            )}
                            {field.hint && <small>{field.hint}</small>}
                          </label>
                        )
                      })}
                    </div>
                  </fieldset>
                </li>
              )
            })}
          </ol>
        )}
      </section>

      <section className="publication-fields-editor" aria-labelledby={contributorsHeadingId}>
        <div className="publication-fields-heading">
          <div>
            <h3 id={contributorsHeadingId}>Contributors</h3>
            <p className="editor-muted">Add each contributor and their role, if applicable.</p>
          </div>
          <button
            type="button"
            className="button lime"
            onClick={() =>
              setContributorRows((current) => [
                ...current,
                {
                  id: `new-${nextContributorId.current++}`,
                  name: '',
                  role: '',
                },
              ])
            }
          >
            Add contributor
          </button>
        </div>
        {contributorRows.length === 0 ? (
          <p className="publication-editor-empty">No additional contributors.</p>
        ) : (
          <div className="publication-contributor-list">
            {contributorRows.map((contributor, index) => (
              <div className="publication-contributor-row" key={contributor.id}>
                <label className="editor-field">
                  <span>Contributor name</span>
                  <input
                    value={contributor.name}
                    maxLength={240}
                    onChange={(event) => updateContributor(index, 'name', event.target.value)}
                  />
                </label>
                <label className="editor-field">
                  <span>Role (optional)</span>
                  <input
                    value={contributor.role}
                    maxLength={120}
                    onChange={(event) => updateContributor(index, 'role', event.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className="publication-contributor-remove"
                  onClick={() =>
                    setContributorRows((current) =>
                      current.filter((item) => item.id !== contributor.id),
                    )
                  }
                  aria-label={`Remove contributor ${index + 1}`}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
