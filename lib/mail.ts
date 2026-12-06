import nodemailer from 'nodemailer';

import { getEnv } from '@/lib/env';
import { escapeHtml } from '@/lib/sanitize';

/**
 * Outbound mail.
 *
 * Every interpolated value below is attacker-controlled: group names and
 * display names come straight from user input, and these messages are
 * delivered to arbitrary third-party addresses. They all go through
 * `escapeHtml` — otherwise a group named
 * `<a href="https://evil.tld">Verify your account</a>` turns the app into a
 * phishing relay with our domain in the From line.
 */

const getTransporter = () => {
  const { GMAIL_USER: user, GMAIL_APP_PASSWORD: pass } = getEnv();

  if (!user || !pass) {
    console.warn(
      '[mail] GMAIL_USER / GMAIL_APP_PASSWORD are not set. Notifications will be logged to the console.'
    );
    return null;
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  });
};

const getAppUrl = () => process.env.NEXTAUTH_URL ?? 'http://localhost:3000';

/**
 * Subject lines are plain text, so they are not HTML-escaped — but a bare CR or
 * LF there would let a crafted group name inject extra SMTP headers.
 */
function subjectSafe(text: string): string {
  return text.replace(/[\r\n]+/g, ' ').trim();
}

// ─── Mibu Email Design System (hex-mapped from oklch theme) ───────────────────
// --background       oklch(0.99 0.005 285) → #F8F8FC
// --foreground       oklch(0.18 0.04 285)  → #1C1A2E
// --primary          oklch(0.55 0.22 285)  → #6B4FD8  (violet-indigo)
// --secondary        oklch(0.96 0.015 285) → #F3F2FA
// --border           oklch(0.92 0.015 285) → #ECEAF5
// --muted-foreground oklch(0.50 0.08 285)  → #6E6B8A
// ─────────────────────────────────────────────────────────────────────────────

const wrapTemplate = (
  content: string,
  ctaText?: string,
  ctaUrl?: string,
  preheader?: string
) => `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>mibu · smart expense tracking</title>
  <!--[if mso]>
  <noscript>
    <xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml>
  </noscript>
  <![endif]-->
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body, html {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: #F0EFF9;
      color: #1C1A2E;
      margin: 0;
      padding: 0;
      -webkit-text-size-adjust: 100%;
      -ms-text-size-adjust: 100%;
    }

    .email-outer {
      background-color: #F0EFF9;
      padding: 40px 16px 60px;
    }

    .email-wrapper {
      max-width: 520px;
      margin: 0 auto;
    }

    /* ── Logo Header ── */
    .email-header {
      text-align: center;
      padding-bottom: 28px;
    }
    .logo-mark {
      display: inline-block;
      background: linear-gradient(135deg, #1C1A2E 0%, #3D2D7E 50%, #6B4FD8 100%);
      border-radius: 20px;
      padding: 12px 24px;
      margin-bottom: 16px;
    }
    .logo-text {
      font-size: 28px;
      font-weight: 900;
      letter-spacing: -0.06em;
      color: #ffffff;
      line-height: 1;
    }
    .logo-tagline {
      font-size: 11px;
      font-weight: 600;
      color: #6E6B8A;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }

    /* ── Main Card ── */
    .email-card {
      background-color: #ffffff;
      border-radius: 24px;
      border: 1px solid #ECEAF5;
      overflow: hidden;
      box-shadow: 0 8px 40px rgba(107, 79, 216, 0.08), 0 1px 3px rgba(28, 26, 46, 0.06);
    }

    /* ── Card Accent Bar ── */
    .card-accent {
      height: 4px;
      background: linear-gradient(90deg, #6B4FD8 0%, #9B7EF8 50%, #C4B5FD 100%);
    }

    /* ── Card Body ── */
    .card-body {
      padding: 36px 36px 32px;
    }

    /* ── Greeting ── */
    .greeting {
      font-size: 22px;
      font-weight: 800;
      color: #1C1A2E;
      letter-spacing: -0.03em;
      margin-bottom: 20px;
      line-height: 1.3;
    }

    /* ── Body Text ── */
    .body-text {
      font-size: 15px;
      line-height: 1.7;
      color: #3D3950;
      margin-bottom: 16px;
    }
    .body-text strong {
      color: #1C1A2E;
      font-weight: 700;
    }

    /* ── Info Box ── */
    .info-box {
      background: linear-gradient(135deg, #F3F2FA 0%, #EDE9FD 100%);
      border: 1px solid #ECEAF5;
      border-left: 3px solid #6B4FD8;
      border-radius: 14px;
      padding: 16px 18px;
      margin: 24px 0;
    }
    .info-box-label {
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #6B4FD8;
      margin-bottom: 4px;
    }
    .info-box-value {
      font-size: 14px;
      font-weight: 700;
      color: #1C1A2E;
    }

    /* ── CTA Button ── */
    .cta-container {
      text-align: center;
      margin: 32px 0 8px;
    }
    .cta-button {
      display: inline-block;
      background: linear-gradient(135deg, #1C1A2E 0%, #3D2D7E 60%, #6B4FD8 100%);
      color: #ffffff !important;
      text-decoration: none;
      padding: 15px 36px;
      border-radius: 50px;
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0.02em;
      box-shadow: 0 4px 20px rgba(107, 79, 216, 0.35);
    }
    .cta-hint {
      font-size: 11px;
      color: #9B98B2;
      text-align: center;
      margin-top: 12px;
    }

    /* ── Divider ── */
    .divider {
      height: 1px;
      background-color: #ECEAF5;
      margin: 28px 0;
    }

    /* ── Feature Pills ── */
    .feature-row {
      display: table;
      width: 100%;
      border-spacing: 8px;
    }
    .feature-pill {
      display: inline-block;
      background-color: #F3F2FA;
      border: 1px solid #ECEAF5;
      border-radius: 50px;
      padding: 6px 14px;
      font-size: 11px;
      font-weight: 600;
      color: #3D3950;
      margin: 3px;
    }

    /* ── Footer ── */
    .email-footer {
      text-align: center;
      padding-top: 28px;
    }
    .footer-text {
      font-size: 11px;
      color: #9B98B2;
      line-height: 1.8;
    }
    .footer-brand {
      font-size: 13px;
      font-weight: 800;
      color: #6E6B8A;
      letter-spacing: -0.04em;
      margin-bottom: 6px;
    }
    .footer-link {
      color: #6B4FD8;
      text-decoration: none;
      font-weight: 600;
    }

    @media (max-width: 540px) {
      .card-body { padding: 24px 20px 22px !important; }
      .greeting { font-size: 19px !important; }
      .body-text { font-size: 14px !important; }
    }
  </style>
</head>
<body>
  ${preheader ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>` : ''}
  <div class="email-outer">
    <div class="email-wrapper">

      <!-- Header / Logo -->
      <div class="email-header">
        <div class="logo-mark">
          <div class="logo-text">mibu</div>
        </div>
        <div class="logo-tagline">Smart Expense Tracking</div>
      </div>

      <!-- Main Card -->
      <div class="email-card">
        <div class="card-accent"></div>
        <div class="card-body">
          ${content}

          ${ctaText && ctaUrl ? `
          <div class="cta-container">
            <a href="${ctaUrl}" class="cta-button">${ctaText} &rarr;</a>
          </div>
          <p class="cta-hint">Button not working? <a href="${ctaUrl}" style="color:#6B4FD8;text-decoration:none;font-weight:600;">Click here</a></p>
          ` : ''}
        </div>
      </div>

      <!-- Footer -->
      <div class="email-footer">
        <div class="footer-brand">mibu</div>
        <div class="footer-text">
          This is an automated notification from <strong>mibu</strong> expense tracker.<br>
          &copy; ${new Date().getFullYear()} mibu &middot; made with ♥ &middot;
          <a href="${getAppUrl()}" class="footer-link">Open App</a>
        </div>
      </div>

    </div>
  </div>
</body>
</html>`;

/** Indian-format currency for email bodies (no Intl locale surprises server-side). */
function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDay(date: Date): string {
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ─── Group Invite Email ───────────────────────────────────────────────────────
export async function sendGroupInviteEmail(toEmail: string, groupName: string, creatorName: string) {
  const creator = escapeHtml(creatorName);
  const group = escapeHtml(groupName);
  const recipient = escapeHtml(toEmail);

  const content = `
    <h2 class="greeting">You're invited! 🎉</h2>

    <p class="body-text">
      Hey there! <strong>${creator}</strong> has invited you to join a group on <strong>mibu</strong> — the smart way to split bills and track shared expenses.
    </p>

    <div class="info-box">
      <div class="info-box-label">Group Invitation</div>
      <div class="info-box-value">📁 ${group}</div>
    </div>

    <p class="body-text">
      Even though you don't have an account yet, your spot in <strong>"${group}"</strong> is already reserved. Just sign in with your Google account using <strong>${recipient}</strong> and you'll be added to the group instantly.
    </p>

    <div class="divider"></div>

    <p style="font-size:12px;color:#6E6B8A;text-align:center;margin:0;">
      Split bills &middot; Track balances &middot; Settle up easily
    </p>
  `;

  const html = wrapTemplate(
    content,
    'Join Group on mibu',
    `${getAppUrl()}/login`,
    `${creator} invited you to join "${group}" on mibu`
  );

  const transporter = getTransporter();
  if (!transporter) {
    console.log(`[INVITE EMAIL LOG] To: ${toEmail} · Group: "${groupName}"`);
    return;
  }

  try {
    await transporter.sendMail({
      from: `"mibu" <${process.env.GMAIL_USER ?? ''}>`,
      to: toEmail,
      subject: subjectSafe(`${creatorName} invited you to "${groupName}" on mibu 💸`),
      html,
    });
  } catch (error) {
    console.error('Error sending invite email:', error);
  }
}

// ─── Group Created Email ──────────────────────────────────────────────────────
export async function sendGroupCreatedEmail(toEmail: string, groupName: string, creatorName: string, isCreator: boolean) {
  const creator = escapeHtml(creatorName);
  const group = escapeHtml(groupName);

  const content = isCreator
    ? `
      <h2 class="greeting">Group created! 🚀</h2>

      <p class="body-text">
        Hey <strong>${creator}</strong>! Your new group is live and ready to go.
      </p>

      <div class="info-box">
        <div class="info-box-label">Your New Group</div>
        <div class="info-box-value">📁 ${group}</div>
      </div>

      <p class="body-text">
        You can now start adding shared expenses, track who owes what, and settle balances — all in one place. Invite links have already been sent to your group members.
      </p>

      <div class="divider"></div>

      <p style="font-size:12px;color:#6E6B8A;text-align:center;margin:0;">
        Add expenses &middot; Split automatically &middot; Settle with one tap
      </p>
    `
    : `
      <h2 class="greeting">You've been added to a group 👥</h2>

      <p class="body-text">
        Hey there! You have been added to a new shared expense group on <strong>mibu</strong>.
      </p>

      <div class="info-box">
        <div class="info-box-label">Created by ${creator}</div>
        <div class="info-box-value">📁 ${group}</div>
      </div>

      <p class="body-text">
        Log in to view the group dashboard, see how expenses are being split, and settle any outstanding balances easily.
      </p>

      <div class="divider"></div>

      <p style="font-size:12px;color:#6E6B8A;text-align:center;margin:0;">
        Track shared bills &middot; Know who owes what &middot; No more awkward conversations
      </p>
    `;

  const html = wrapTemplate(
    content,
    isCreator ? 'Open Your Group' : 'View Group',
    `${getAppUrl()}/groups`,
    isCreator
      ? `"${group}" is ready — start adding expenses!`
      : `${creator} added you to "${group}" on mibu`
  );

  const transporter = getTransporter();
  if (!transporter) {
    console.log(`[GROUP CREATED EMAIL LOG] To: ${toEmail} · Group: "${groupName}"`);
    return;
  }

  try {
    await transporter.sendMail({
      from: `"mibu" <${process.env.GMAIL_USER ?? ''}>`,
      to: toEmail,
      subject: subjectSafe(
        isCreator
          ? `Your group "${groupName}" is live! 🚀`
          : `${creatorName} added you to "${groupName}" on mibu 💸`
      ),
      html,
    });
  } catch (error) {
    console.error('Error sending group created email:', error);
  }
}

// ─── Spending Digest Email ────────────────────────────────────────────────────

export interface DigestSummary {
  from: Date;
  to: Date;
  spent: number;
  transactionCount: number;
  categories: Array<{ name: string; amount: number }>;
}

/**
 * The periodic spending summary behind the `emailDigest` preference.
 *
 * Throws on delivery failure so the caller can decide whether to stamp
 * `lastDigestSentAt` — unlike the group emails, a silently dropped digest would
 * be recorded as sent and the period skipped for good.
 */
export async function sendSpendingDigestEmail(
  toEmail: string,
  userName: string,
  cadence: 'weekly' | 'monthly',
  summary: DigestSummary
) {
  const name = escapeHtml(userName.split(' ')[0] || 'there');
  const label = cadence === 'weekly' ? 'week' : 'month';
  const range = `${formatDay(summary.from)} – ${formatDay(summary.to)}`;

  const categoryRows = summary.categories
    .map(
      ({ name: category, amount }) => `
      <tr>
        <td style="padding:8px 0;font-size:14px;color:#3D3950;">${escapeHtml(category)}</td>
        <td style="padding:8px 0;font-size:14px;font-weight:700;color:#1C1A2E;text-align:right;">${formatINR(amount)}</td>
      </tr>`
    )
    .join('');

  const content = `
    <h2 class="greeting">Your ${label} in numbers 📊</h2>

    <p class="body-text">
      Hey <strong>${name}</strong>! Here's how the last ${label} looked — ${summary.transactionCount}
      transaction${summary.transactionCount === 1 ? '' : 's'} between ${range}.
    </p>

    <div class="info-box">
      <div class="info-box-label">Total spent</div>
      <div class="info-box-value" style="font-size:22px;">${formatINR(summary.spent)}</div>
    </div>

    <div class="divider"></div>

    <p class="body-text" style="font-weight:700;margin-bottom:4px;">Where it went</p>
    <table role="presentation" width="100%" style="border-collapse:collapse;">
      ${categoryRows}
    </table>

    <div class="divider"></div>

    <p style="font-size:12px;color:#6E6B8A;text-align:center;margin:0;">
      Don't want these? Turn digests off under Profile &rsaquo; Email digest.
    </p>
  `;

  const html = wrapTemplate(
    content,
    'Open mibu',
    `${getAppUrl()}/analytics`,
    `You spent ${formatINR(summary.spent)} this ${label}`
  );

  const transporter = getTransporter();
  if (!transporter) {
    console.log(`[DIGEST EMAIL LOG] To: ${toEmail} · ${label} · spent ${summary.spent}`);
    return;
  }

  await transporter.sendMail({
    from: `"mibu" <${process.env.GMAIL_USER ?? ''}>`,
    to: toEmail,
    subject: subjectSafe(`Your ${label}ly mibu digest · ${formatINR(summary.spent)} spent`),
    html,
  });
}
