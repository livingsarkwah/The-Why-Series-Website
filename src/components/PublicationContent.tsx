import type { Json } from '@/lib/supabase/database.types'
import { CopyPublicationText } from './CopyPublicationText'
import { SignedPublicationImage } from './SignedPublicationImage'

type Block = { [key: string]: Json | undefined }

function isBlock(value: Json): value is Block {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asText(block: Block, key: string) {
  const value = block[key]
  return typeof value === 'string' ? value.trim() : ''
}

function paragraphs(text: string) {
  return text
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
}

function lines(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

function ContentParagraphs({ text }: { text: string }) {
  return paragraphs(text).map((paragraph, index) => (
    <p key={`${index}-${paragraph.slice(0, 20)}`}>{paragraph}</p>
  ))
}

function copyText(block: Block, fields: string[]) {
  return fields
    .map((field) => asText(block, field))
    .filter(Boolean)
    .join('\n\n')
}

function safeImageSource(source: string) {
  if (source.startsWith('/') && !source.startsWith('//')) return source
  try {
    const url = new URL(source)
    return url.protocol === 'https:' ? source : null
  } catch {
    return null
  }
}

function renderBlock(block: Block, index: number) {
  const type = asText(block, 'type')
  const title = asText(block, 'title')
  const text = asText(block, 'text')
  const key = `${type}-${index}`

  if (!type || block.placeholder === true || type === 'FAQ') return null

  switch (type) {
    case 'Introduction':
    case 'Standard text':
    case 'Conclusion':
    case 'Bibliography':
      return (
        <section
          className={`content-block content-${type.toLowerCase().replaceAll(' ', '-')}`}
          key={key}
        >
          {title && <h2>{title}</h2>}
          <ContentParagraphs text={text} />
        </section>
      )
    case 'Section heading':
      return title ? (
        <h2 className="content-section-heading" key={key}>
          {title}
        </h2>
      ) : null
    case 'Hadith':
    case 'Quranic verse':
      return (
        <figure
          className={`content-quotation content-${type.toLowerCase().replaceAll(' ', '-')}`}
          key={key}
        >
          {title && <p className="content-quotation-title">{title}</p>}
          {asText(block, 'arabic') && (
            <p className="content-arabic" lang="ar" dir="rtl">
              {asText(block, 'arabic')}
            </p>
          )}
          {text && <blockquote>{text}</blockquote>}
          {asText(block, 'source') && <figcaption>{asText(block, 'source')}</figcaption>}
          {copyText(block, ['title', 'arabic', 'text', 'source']) && (
            <CopyPublicationText text={copyText(block, ['title', 'arabic', 'text', 'source'])} />
          )}
        </figure>
      )
    case 'Explanatory note':
      return (
        <aside className="content-explanatory-note" key={key}>
          {title && <h3>{title}</h3>}
          <ContentParagraphs text={text} />
        </aside>
      )
    case 'Pull quote':
      return (
        <figure className="content-pull-quote" key={key} data-reveal="">
          <blockquote>{text}</blockquote>
          {asText(block, 'source') && <figcaption>{asText(block, 'source')}</figcaption>}
          {copyText(block, ['text', 'source']) && (
            <CopyPublicationText text={copyText(block, ['text', 'source'])} />
          )}
        </figure>
      )
    case 'Timeline':
      return (
        <section className="content-timeline" key={key}>
          {title && <h2>{title}</h2>}
          <ol>
            {lines(text).map((line, lineIndex) => {
              const separator = line.indexOf(' — ')
              return (
                <li key={`${lineIndex}-${line}`}>
                  {separator > 0 ? (
                    <>
                      <strong>{line.slice(0, separator)}</strong>
                      <span>{line.slice(separator + 3)}</span>
                    </>
                  ) : (
                    <span>{line}</span>
                  )}
                </li>
              )
            })}
          </ol>
        </section>
      )
    case 'Image': {
      const alt = asText(block, 'alt')
      const source = safeImageSource(asText(block, 'url'))
      return (
        <figure className="content-image" key={key}>
          <div className="content-image-frame">
            <SignedPublicationImage src={source} alt={alt || title || 'Publication illustration'} />
          </div>
          {(title || text) && (
            <figcaption>
              {title && <strong>{title}</strong>}
              {text && <span>{text}</span>}
            </figcaption>
          )}
        </figure>
      )
    }
    case 'Key takeaways':
      return (
        <section className="content-takeaways" key={key}>
          {title && <h2>{title}</h2>}
          <ul>
            {lines(text).map((line, lineIndex) => {
              const separator = line.indexOf(':')
              return (
                <li key={`${lineIndex}-${line}`}>
                  {separator > 0 ? (
                    <>
                      <strong>{line.slice(0, separator)}:</strong>
                      <span>{line.slice(separator + 1).trim()}</span>
                    </>
                  ) : (
                    line
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )
    case 'Scholarly quote': {
      const verified = asText(block, 'verification_status') === 'verified'
      if (!verified) return null
      return (
        <figure className="content-quotation content-scholarly-quote" key={key}>
          {title && <p className="content-quotation-title">{title}</p>}
          {text && <blockquote>{text}</blockquote>}
          {asText(block, 'source') && <figcaption>{asText(block, 'source')}</figcaption>}
          {copyText(block, ['title', 'text', 'source']) && (
            <CopyPublicationText text={copyText(block, ['title', 'text', 'source'])} />
          )}
        </figure>
      )
    }
    case 'Explanatory quote':
      return (
        <figure className="content-quotation content-explanatory-quote" key={key}>
          {title && <p className="content-quotation-title">{title}</p>}
          {text && <blockquote>{text}</blockquote>}
          {asText(block, 'source') && <figcaption>{asText(block, 'source')}</figcaption>}
          {copyText(block, ['title', 'text', 'source']) && (
            <CopyPublicationText text={copyText(block, ['title', 'text', 'source'])} />
          )}
        </figure>
      )
    case 'Related content':
      return (
        <section className="content-related" key={key}>
          {title && <h2>{title}</h2>}
          <ul>
            {lines(text).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      )
    default:
      return (
        <aside className="content-unsupported" key={key}>
          This publication section is not available in this reader.
        </aside>
      )
  }
}

export function PublicationContent({ content }: { content: Json }) {
  if (!Array.isArray(content)) {
    return <p className="reader-empty">Publication content is not available.</p>
  }

  const blocks = content.filter(isBlock)
  if (blocks.length === 0) {
    return <p className="reader-empty">This publication has no reading content yet.</p>
  }

  return <div className="publication-content">{blocks.map(renderBlock)}</div>
}
