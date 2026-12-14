const colors = {
  paper: '#f5f3ed',
  white: '#ffffff',
  ink: '#242a25',
  green: '#304b40',
  gold: '#80622f',
  muted: '#69716b',
  line: '#deddd5',
}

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

function emailHeader() {
  return `<tr><td style="padding:34px 38px 25px;border-bottom:1px solid ${colors.line};"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td><div style="font-family:Georgia,'Times New Roman',serif;font-size:21px;line-height:1.2;letter-spacing:1.5px;color:${colors.ink};font-weight:bold;">THE WHY SERIES</div><div style="padding-top:7px;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.5;letter-spacing:.5px;color:${colors.muted};">Understanding Islam, One Question at a Time.</div></td></tr></table></td></tr>`
}

function emailFooter({ websiteUrl, contactUrl, unsubscribeUrl }: EmailLinks) {
  const unsubscribeLink = unsubscribeUrl
    ? `&nbsp;&nbsp;·&nbsp;&nbsp;<a href="${escapeHtml(unsubscribeUrl)}" style="color:${colors.green};text-decoration:underline;">Unsubscribe</a>`
    : ''

  return `<tr><td style="padding:26px 38px 32px;border-top:1px solid ${colors.line};"><p style="margin:0 0 7px;font-family:Georgia,'Times New Roman',serif;font-size:15px;line-height:1.4;color:${colors.ink};">THE WHY SERIES</p><p style="margin:0 0 13px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:${colors.muted};">Thank you for your interest in thoughtful questions and careful learning.</p><p style="margin:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.8;color:${colors.muted};"><a href="${escapeHtml(websiteUrl)}" style="color:${colors.green};text-decoration:underline;">Visit the website</a>&nbsp;&nbsp;·&nbsp;&nbsp;<a href="${escapeHtml(contactUrl)}" style="color:${colors.green};text-decoration:underline;">Contact</a>${unsubscribeLink}</p><p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:10px;line-height:1.5;color:${colors.muted};">An independent publication exploring Islam with care.</p></td></tr>`
}

function emailLayout(content: string, links: EmailLinks) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><title>THE WHY SERIES</title></head><body style="margin:0;padding:0;background-color:${colors.paper};"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${colors.paper}" style="width:100%;background-color:${colors.paper};"><tr><td align="center" style="padding:24px 12px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${colors.white}" style="width:100%;max-width:600px;background-color:${colors.white};"><tbody>${emailHeader()}<tr><td style="padding:38px 38px 42px;font-family:Arial,Helvetica,sans-serif;color:${colors.ink};">${content}</td></tr>${emailFooter(links)}</tbody></table></td></tr></table></body></html>`
}

function primaryButton(label: string, href: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 22px;"><tr><td align="center" bgcolor="${colors.green}" style="background-color:${colors.green};"><a href="${escapeHtml(href)}" style="display:inline-block;padding:16px 24px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.2;font-weight:bold;letter-spacing:1px;color:${colors.white};text-decoration:none;">${escapeHtml(label)}</a></td></tr></table>`
}

export function renderNewsletterConfirmationEmail(input: {
  confirmationUrl: string
  websiteUrl: string
  contactUrl: string
}) {
  const content = `<p style="margin:0 0 12px;font-family:Arial,Helvetica,sans-serif;font-size:10px;line-height:1.4;font-weight:bold;letter-spacing:1.5px;color:${colors.gold};">A NOTE FROM THE EDITORS</p><h1 style="margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-size:34px;line-height:1.15;font-weight:normal;color:${colors.ink};">Welcome to the conversation.</h1><p style="margin:0 0 14px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.75;color:${colors.muted};">You are receiving this message because someone entered this email address to hear from THE WHY SERIES. Please confirm your subscription to receive thoughtful announcements when new publications are released.</p>${primaryButton('CONFIRM MY SUBSCRIPTION', input.confirmationUrl)}<p style="margin:0 0 8px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:${colors.muted};">If the button does not work, copy and paste this address into your browser:</p><p style="margin:0;word-break:break-all;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.7;"><a href="${escapeHtml(input.confirmationUrl)}" style="color:${colors.green};text-decoration:underline;">${escapeHtml(input.confirmationUrl)}</a></p><p style="margin:22px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:${colors.muted};">If you did not request this, you can safely ignore this email.</p>`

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
    ? `<tr><td style="padding:0 0 28px;"><img src="${escapeHtml(publication.coverUrl)}" alt="${title} cover" width="520" style="display:block;width:100%;max-width:520px;height:auto;margin:0 auto;border:0;outline:none;text-decoration:none;"></td></tr>`
    : ''
  const editionLabel = edition
    ? `<p style="margin:0 0 12px;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.5;letter-spacing:1px;text-transform:uppercase;color:${colors.muted};">Edition ${escapeHtml(edition)}</p>`
    : ''
  const content = `<p style="margin:0 0 12px;font-family:Arial,Helvetica,sans-serif;font-size:10px;line-height:1.4;font-weight:bold;letter-spacing:1.5px;color:${colors.gold};">NEW RELEASE</p><h1 style="margin:0 0 23px;font-family:Georgia,'Times New Roman',serif;font-size:32px;line-height:1.2;font-weight:normal;color:${colors.ink};">A new publication is here.</h1><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${cover}<tr><td>${editionLabel}<h2 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-size:25px;line-height:1.25;font-weight:normal;color:${colors.ink};">${title}</h2><p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.8;color:${colors.muted};">${escapeHtml(publication.description)}</p></td></tr></table>${primaryButton('READ THE PUBLICATION', input.publicationUrl)}<p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.7;color:${colors.muted};">Continue exploring at <a href="${escapeHtml(input.websiteUrl)}" style="color:${colors.green};text-decoration:underline;">our website</a>.</p>`

  return emailLayout(content, input)
}
