const colors = {
  paper: '#f3f0e7',
  white: '#ffffff',
  ink: '#171916',
  charcoal: '#292c29',
  green: '#174d3b',
  gold: '#c5a66a',
  goldText: '#8a6d34',
  lime: '#d6f36a',
  muted: '#5f655f',
  line: '#e2ddcf',
}

const fontSans = "Arial,Helvetica,sans-serif"
const fontSerif = "Georgia,'Times New Roman',serif"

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
  return `<tr><td align="left" bgcolor="${colors.green}" style="padding:30px 38px 26px;background-color:${colors.green};"><a href="${escapeHtml(websiteUrl)}" style="text-decoration:none;"><img src="${escapeHtml(logoUrl)}" width="200" height="85" alt="THE WHY SERIES" style="display:block;width:200px;height:auto;max-width:100%;border:0;outline:none;text-decoration:none;color:${colors.paper};font-family:${fontSerif};font-size:20px;letter-spacing:1.5px;"></a></td></tr><tr><td bgcolor="${colors.green}" style="padding:0 38px 22px;background-color:${colors.green};"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-top:1px solid ${colors.gold};padding-top:12px;font-family:${fontSans};font-size:11px;line-height:1.5;letter-spacing:.6px;color:${colors.paper};">Understanding Islam, one question at a time.</td></tr></table></td></tr>`
}

function emailFooter({ websiteUrl, contactUrl, unsubscribeUrl }: EmailLinks) {
  const link = (href: string, label: string) =>
    `<a href="${escapeHtml(href)}" style="color:${colors.green};font-weight:bold;text-decoration:underline;">${label}</a>`
  const unsubscribeLink = unsubscribeUrl ? `&nbsp;&nbsp;·&nbsp;&nbsp;${link(unsubscribeUrl, 'Unsubscribe')}` : ''

  return `<tr><td bgcolor="${colors.paper}" style="padding:28px 38px 32px;background-color:${colors.paper};border-top:3px solid ${colors.green};"><p style="margin:0 0 6px;font-family:${fontSerif};font-size:15px;line-height:1.4;letter-spacing:1.5px;color:${colors.green};font-weight:bold;">THE WHY SERIES</p><p style="margin:0 0 14px;font-family:${fontSans};font-size:12px;line-height:1.6;color:${colors.muted};">Thank you for your interest in thoughtful questions and careful learning.</p><p style="margin:0 0 16px;font-family:${fontSans};font-size:11px;line-height:1.8;color:${colors.muted};">${link(websiteUrl, 'Visit the website')}&nbsp;&nbsp;·&nbsp;&nbsp;${link(contactUrl, 'Contact')}${unsubscribeLink}</p><p style="margin:0;padding-top:14px;border-top:1px solid ${colors.line};font-family:${fontSans};font-size:10px;line-height:1.5;letter-spacing:.4px;color:${colors.muted};">An independent publication exploring Islam with care.</p></td></tr>`
}

function emailLayout(content: string, links: EmailLinks) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>THE WHY SERIES</title><style>@media only screen and (max-width:620px){.tws-pad{padding-left:24px!important;padding-right:24px!important}.tws-h1{font-size:27px!important}}</style></head><body style="margin:0;padding:0;background-color:${colors.paper};"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${colors.paper}" style="width:100%;background-color:${colors.paper};"><tr><td align="center" style="padding:24px 12px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${colors.white}" style="width:100%;max-width:600px;background-color:${colors.white};border:1px solid ${colors.line};"><tbody>${emailHeader(links.websiteUrl)}<tr><td class="tws-pad" style="padding:38px 38px 42px;font-family:${fontSans};color:${colors.ink};">${content}</td></tr>${emailFooter(links)}</tbody></table></td></tr></table></body></html>`
}

function eyebrow(label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 14px;"><tr><td width="22" style="width:22px;border-top:2px solid ${colors.gold};font-size:0;line-height:0;">&nbsp;</td><td style="padding-left:10px;font-family:${fontSans};font-size:10px;line-height:1.4;font-weight:bold;letter-spacing:1.8px;color:${colors.goldText};">${label}</td></tr></table>`
}

function primaryButton(label: string, href: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 22px;"><tr><td align="center" bgcolor="${colors.green}" style="background-color:${colors.green};border-radius:999px;"><a href="${escapeHtml(href)}" style="display:inline-block;padding:16px 28px;font-family:${fontSans};font-size:12px;line-height:1.2;font-weight:bold;letter-spacing:1.2px;color:${colors.white};text-decoration:none;border-radius:999px;">${escapeHtml(label)}&nbsp;&nbsp;<span style="color:${colors.lime};">&rarr;</span></a></td></tr></table>`
}

export function renderNewsletterConfirmationEmail(input: {
  confirmationUrl: string
  websiteUrl: string
  contactUrl: string
}) {
  const content = `${eyebrow('A NOTE FROM THE EDITORS')}<h1 class="tws-h1" style="margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-size:34px;line-height:1.15;font-weight:normal;color:${colors.green};">Welcome to the conversation.</h1><p style="margin:0 0 14px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.75;color:${colors.muted};">You are receiving this message because someone entered this email address to hear from THE WHY SERIES. Please confirm your subscription to receive thoughtful announcements when new publications are released.</p>${primaryButton('CONFIRM MY SUBSCRIPTION', input.confirmationUrl)}<p style="margin:0 0 8px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:${colors.muted};">If the button does not work, copy and paste this address into your browser:</p><p style="margin:0;word-break:break-all;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.7;"><a href="${escapeHtml(input.confirmationUrl)}" style="color:${colors.green};text-decoration:underline;">${escapeHtml(input.confirmationUrl)}</a></p><p style="margin:22px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:${colors.muted};">If you did not request this, you can safely ignore this email.</p>`

  return emailLayout(content, input)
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
  const edition = publication.edition?.trim()
  const cover = publication.coverUrl
    ? `<tr><td bgcolor="${colors.paper}" align="center" style="padding:24px;background-color:${colors.paper};"><img src="${escapeHtml(publication.coverUrl)}" alt="${title} cover" width="476" style="display:block;width:100%;max-width:476px;height:auto;margin:0 auto;border:0;outline:none;text-decoration:none;"></td></tr>`
    : ''
  const editionLabel = edition
    ? `<p style="margin:0 0 12px;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.5;letter-spacing:1px;text-transform:uppercase;color:${colors.muted};">Edition ${escapeHtml(edition)}</p>`
    : ''
  const content = `${eyebrow('NEW RELEASE')}<h1 class="tws-h1" style="margin:0 0 23px;font-family:Georgia,'Times New Roman',serif;font-size:32px;line-height:1.2;font-weight:normal;color:${colors.green};">A new publication is here.</h1><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${cover}<tr><td style="padding-top:26px;">${editionLabel}<h2 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;font-weight:normal;color:${colors.ink};">${title}</h2><p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.8;color:${colors.muted};">${escapeHtml(publication.description)}</p></td></tr></table>${primaryButton('READ THE PUBLICATION', input.publicationUrl)}<p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.7;color:${colors.muted};">Continue exploring at <a href="${escapeHtml(input.websiteUrl)}" style="color:${colors.green};text-decoration:underline;">our website</a>.</p>`

  return emailLayout(content, input)
}
