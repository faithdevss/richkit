// Delivering the key. Resend and Postmark are both a single POST, so the
// provider is whichever API key is configured.
const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  )

const opening = ({ renewal, permanent, payload }) =>
  payload?.plan === 'solo'
    ? soloOpening
    : permanent
      ? 'Your permanent RichKit Pro lifetime key is ready. It replaces the key we sent when you bought.'
      : renewal
        ? 'Your RichKit Pro licence has been renewed.'
        : 'Thanks for buying RichKit Pro.'

const soloOpening = 'Here is your free RichKit Pro solo-developer key.'
const soloNote = (expires) =>
  `By claiming it you confirmed you are the only developer using RichKit Pro, and not acting for a team or company. ` +
  `The key works until ${expires}. Then claim a new one if that is still true; if a second developer joins, buy a plan.`

// A lifetime purchase starts on a key that covers releases up to `finalizeOn`;
// the permanent one follows once the refund window has closed.
const provisionalNote = (finalizeOn) =>
  `Your permanent lifetime key, covering every future release, is emailed automatically on ${finalizeOn}, ` +
  'once the refund window has closed. There is nothing to do until then — this key works straight away.'

function body({ key, payload, renewal, finalizeOn, permanent }) {
  const covers = payload.updatesUntil
    ? `every RichKit release published up to and including ${payload.updatesUntil}`
    : 'every RichKit release, now and in future'
  const lines = [
    opening({ renewal, permanent, payload }),
    '',
    'Your licence key:',
    '',
    key,
    '',
    'Register it once, before or after the first editor mounts:',
    '',
    "  import { setLicenseKey } from '@richkitjs/license'",
    `  setLicenseKey('${key.slice(0, 24)}…')`,
    '',
    ...(payload.expires
      ? [soloNote(payload.expires)]
      : [
          `This key covers ${covers}. Builds you have already shipped keep working for ever — a lapsed`,
          'licence never breaks production, it only stops covering newer releases.',
        ]),
    ...(finalizeOn ? ['', provisionalNote(finalizeOn)] : []),
    '',
    `Licence: ${payload.company} · ${payload.plan} · ref ${payload.id}`,
    'Lost the key? Reply to this email and we will resend it.',
  ]
  return lines.join('\n')
}

function html({ key, payload, renewal, finalizeOn, permanent }) {
  return (
    `<div style="font:14px/1.6 system-ui,sans-serif;color:#111">` +
    `<p>${opening({ renewal, permanent, payload })}</p>` +
    `<p>Your licence key:</p>` +
    `<pre style="white-space:pre-wrap;word-break:break-all;background:#f5f5f5;padding:12px;border-radius:8px;font:12px/1.5 ui-monospace,monospace">${escapeHtml(key)}</pre>` +
    `<p>Register it once with <code>setLicenseKey()</code> from <code>@richkitjs/license</code>.</p>` +
    (payload.expires
      ? `<p>${escapeHtml(soloNote(payload.expires))}</p>`
      : `<p>This key covers ${payload.updatesUntil ? `every RichKit release up to and including <strong>${escapeHtml(payload.updatesUntil)}</strong>` : 'every RichKit release, now and in future'}. Builds you have already shipped keep working for ever.</p>`) +
    (finalizeOn ? `<p>${escapeHtml(provisionalNote(finalizeOn))}</p>` : '') +
    `<p style="color:#666;font-size:12px">${escapeHtml(payload.company)} · ${escapeHtml(payload.plan)} · ref ${escapeHtml(payload.id)}</p>` +
    `</div>`
  )
}

/**
 * Send the key. Throws on a provider error so the caller can return a non-2xx
 * and let Lemon Squeezy retry; the key itself is already stored by then.
 */
export async function sendLicenseEmail(
  config,
  { to, key, payload, renewal = false, finalizeOn, permanent = false },
) {
  const subject = permanent
    ? 'Your permanent RichKit Pro lifetime key'
    : renewal
      ? 'Your RichKit Pro licence key (renewed)'
      : 'Your RichKit Pro licence key'
  const content = { key, payload, renewal, finalizeOn, permanent }
  if (!config.apiKey) {
    console.warn(`[email] no provider configured — key for ${to} stored but not sent`)
    return { sent: false }
  }

  const isPostmark = config.provider === 'postmark'
  const url = isPostmark ? 'https://api.postmarkapp.com/email' : 'https://api.resend.com/emails'
  const headers = isPostmark
    ? { 'X-Postmark-Server-Token': config.apiKey, 'Content-Type': 'application/json' }
    : { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' }
  const message = isPostmark
    ? {
        From: config.from,
        To: to,
        Bcc: config.bcc || undefined,
        Subject: subject,
        TextBody: body(content),
        HtmlBody: html(content),
        MessageStream: config.stream ?? 'outbound',
      }
    : {
        from: config.from,
        to,
        bcc: config.bcc || undefined,
        subject,
        text: body(content),
        html: html(content),
      }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) {
    throw new Error(`mail provider ${response.status}: ${(await response.text()).slice(0, 300)}`)
  }
  return { sent: true }
}
