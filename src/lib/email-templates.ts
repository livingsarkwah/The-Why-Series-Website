// The values in src/app/(frontend)/brand/tokens.css. Email needs them inline.
const colors = {
  paper: '#f3f0e7',
  paper2: '#e9e4d6',
  page: '#faf8f2',
  ink: '#171916',
  green: '#174d3b',
  lime: '#d6f36a',
  muted: '#5e655f',
  mutedOnGreen: '#b9c2ba',
  rule: '#d8d2c1',
}

// Aesthetic and Onest do not load in most email apps, so fixed headlines are
// pictures and live text falls back to these.
const fontSans = "Onest,'Segoe UI',Arial,Helvetica,sans-serif"
const fontSerif = "Georgia,'Times New Roman',serif"
// The gradient stops some dark modes from recolouring the green behind the pictures.
const onGreen = `background-color:${colors.green};background-image:linear-gradient(${colors.green},${colors.green});`

type EmailLinks = {
  websiteUrl: string
  contactUrl: string
  unsubscribeUrl?: string
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function brandAsset(websiteUrl: string, path: string) {
  return new URL(path, websiteUrl).toString()
}

function emailHeader(websiteUrl: string) {
  const logoUrl = brandAsset(websiteUrl, '/brand-assets/email-logo-horizontal-paper-on-green.png')
  return `<tr><td class="tws-pad" align="left" bgcolor="${colors.green}" style="padding:26px 38px 14px;${onGreen}"><a href="${escapeHtml(websiteUrl)}" style="text-decoration:none;"><img src="${escapeHtml(logoUrl)}" width="168" height="72" alt="THE WHY SERIES" style="display:block;width:168px;height:auto;margin-left:-8px;border:0;color:${colors.paper};font-family:${fontSerif};font-size:20px;"></a></td></tr>`
}

/** The green opening: a headline picture, whose alt text is the headline, then live words. */
function emailOpening(input: {
  websiteUrl: string
  picture: string
  height: number
  headline: string
  content?: string
}) {
  const picture = brandAsset(input.websiteUrl, `/brand-assets/${input.picture}`)
  const words = input.content
    ? `<tr><td class="tws-pad" bgcolor="${colors.green}" style="padding:8px 38px 44px;${onGreen}">${input.content}</td></tr>`
    : ''
  return `<tr><td bgcolor="${colors.green}" style="padding:0;${onGreen}"><h1 style="margin:0;font-family:${fontSerif};font-size:36px;line-height:1.1;font-weight:normal;color:${colors.paper};"><img src="${escapeHtml(picture)}" width="600" height="${input.height}" alt="${escapeHtml(input.headline)}" style="display:block;width:100%;max-width:600px;height:auto;border:0;color:${colors.paper};font-family:${fontSerif};font-size:36px;line-height:1.1;"></h1></td></tr>${words}`
}

function emailFooter({ websiteUrl, contactUrl, unsubscribeUrl }: EmailLinks) {
  const link = (href: string, label: string) =>
    `<a href="${escapeHtml(href)}" style="display:inline-block;padding:8px 18px 8px 0;color:${colors.paper};text-decoration:underline;">${label}</a>`
  return `<tr><td class="tws-pad" bgcolor="${colors.green}" style="padding:36px 38px 34px;${onGreen}"><p style="margin:0 0 18px;font-family:${fontSerif};font-size:24px;line-height:1.2;color:${colors.paper};">Understanding Islam,<br>one question at a time.</p><p style="margin:0 0 18px;font-family:${fontSans};font-size:14px;line-height:1.5;color:${colors.paper};">${link(websiteUrl, 'Visit the website')} ${link(contactUrl, 'Contact')}${unsubscribeUrl ? ` ${link(unsubscribeUrl, 'Unsubscribe')}` : ''}</p><p style="margin:0;font-family:${fontSans};font-size:13px;line-height:1.5;color:${colors.mutedOnGreen};">THE WHY SERIES is an independent publication exploring Islam with care.</p></td></tr>`
}

function emailLayout(input: { preview: string; opening: string; content: string; links: EmailLinks }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>THE WHY SERIES</title><style>@media only screen and (max-width:620px){.tws-outer{padding:0!important}.tws-pad{padding-left:24px!important;padding-right:24px!important}.tws-title{font-size:30px!important}}</style></head><body style="margin:0;padding:0;background-color:${colors.paper2};"><div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeHtml(input.preview)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${colors.paper2}" style="width:100%;background-color:${colors.paper2};"><tr><td class="tws-outer" align="center" style="padding:32px 12px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${colors.paper}" style="width:100%;max-width:600px;background-color:${colors.paper};"><tbody>${emailHeader(input.links.websiteUrl)}${input.opening}${input.content}${emailFooter(input.links)}</tbody></table></td></tr></table></body></html>`
}

function button(label: string, href: string, on: 'green' | 'paper') {
  const [fill, text] = on === 'green' ? [colors.lime, colors.green] : [colors.green, colors.paper]
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 0;"><tr><td align="center" bgcolor="${fill}" style="background-color:${fill};mso-padding-alt:16px 26px;"><a href="${escapeHtml(href)}" style="display:inline-block;padding:16px 26px;font-family:${fontSans};font-size:16px;line-height:1.25;font-weight:600;color:${text};text-decoration:none;">${escapeHtml(label)}</a></td></tr></table>`
}

export function renderNewsletterConfirmationEmail(input: {
  confirmationUrl: string
  websiteUrl: string
  contactUrl: string
}) {
  const small = `font-family:${fontSans};font-size:14px;line-height:1.6;color:${colors.muted};`
  const url = escapeHtml(input.confirmationUrl)

  return emailLayout({
    preview: 'Confirm your subscription to hear when new publications are released.',
    opening: emailOpening({
      websiteUrl: input.websiteUrl,
      picture: 'email-welcome.png',
      height: 452,
      headline: 'Welcome to the conversation',
      content: `<p style="margin:0;font-family:${fontSans};font-size:17px;line-height:1.6;color:${colors.paper};">Please confirm your subscription and we will write to you when a new publication is released.</p>${button('Confirm my subscription', input.confirmationUrl, 'green')}`,
    }),
    content: `<tr><td class="tws-pad" style="padding:34px 38px 38px;"><p style="margin:0 0 6px;${small}">If the button does not work, copy and paste this address into your browser:</p><p style="margin:0 0 20px;word-break:break-all;${small}"><a href="${url}" style="color:${colors.green};text-decoration:underline;">${url}</a></p><p style="margin:0;padding-top:20px;border-top:1px solid ${colors.rule};${small}">You are receiving this because someone entered this email address on our website. If that was not you, you can safely ignore this email.</p></td></tr>`,
    links: input,
  })
}

export function renderPublicationAnnouncementEmail(
  input: {
    publication: {
      title: string
      description: string
      edition?: string | null
      coverUrl?: string | null
    }
    publicationUrl: string
  } & EmailLinks,
) {
  const { publication } = input
  const title = escapeHtml(publication.title)
  const publicationUrl = escapeHtml(input.publicationUrl)
  const edition = publication.edition?.trim()
  // The cover sits on two loose pages, as it does on the website.
  const loosePage = `background-color:${colors.page};border:1px solid #cfc8b5;padding:0 5px 5px 0;`
  const cover = publication.coverUrl
    ? `<tr><td class="tws-pad" align="center" style="padding:44px 38px 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="${loosePage}"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="${loosePage}"><a href="${publicationUrl}" style="text-decoration:none;"><img src="${escapeHtml(publication.coverUrl)}" alt="${title} cover" width="380" style="display:block;width:100%;max-width:380px;height:auto;border:0;color:${colors.green};font-family:${fontSerif};font-size:20px;"></a></td></tr></table></td></tr></table></td></tr>`
    : ''
  const editionLabel = edition
    ? `<p style="margin:12px 0 0;font-family:${fontSans};font-size:14px;line-height:1.5;color:${colors.muted};">Edition ${escapeHtml(edition)}</p>`
    : ''

  return emailLayout({
    preview: publication.description,
    opening: emailOpening({
      websiteUrl: input.websiteUrl,
      picture: 'email-new-publication.png',
      height: 330,
      headline: 'A new publication is here',
    }),
    content: `${cover}<tr><td class="tws-pad" style="padding:40px 38px 48px;"><h2 class="tws-title" style="margin:0;font-family:${fontSerif};font-size:36px;line-height:1.12;font-weight:normal;color:${colors.green};">${title}</h2>${editionLabel}<p style="margin:20px 0 0;font-family:${fontSans};font-size:16px;line-height:1.65;color:${colors.ink};">${escapeHtml(publication.description)}</p>${button('Read the publication', input.publicationUrl, 'paper')}</td></tr>`,
    links: input,
  })
}
