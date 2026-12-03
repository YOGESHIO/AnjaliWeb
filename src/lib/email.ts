import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

let transporter: Transporter | null = null;

export function emailConfigured() {
  return Boolean(process.env.SMTP_HOST);
}

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  }
  return transporter;
}

export type MailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  attachments?: { filename: string; content: string; contentType: string }[];
};

/** Sends an email. Without SMTP configuration, the email is logged instead (development). */
export async function sendMail(mail: MailInput): Promise<boolean> {
  if (!emailConfigured()) {
    console.info(`[email:dev] To: ${mail.to} | Subject: ${mail.subject}\n${mail.text}\n`);
    return false;
  }
  try {
    await getTransporter().sendMail({
      from: process.env.EMAIL_FROM || "no-reply@localhost",
      to: mail.to,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      replyTo: mail.replyTo,
      attachments: mail.attachments,
    });
    return true;
  } catch (err) {
    console.error("[email] send failed", err);
    return false;
  }
}

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Simple branded HTML email layout. All interpolated values must already be escaped. */
export function emailLayout(title: string, bodyHtml: string, businessName: string) {
  return `<!doctype html><html><body style="margin:0;background:#FAFAF7;font-family:Segoe UI,Arial,sans-serif;color:#202938">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e8e4da">
<tr><td style="background:#142B4A;padding:20px 28px;color:#fff;font-size:18px;font-weight:600">${escapeHtml(businessName)}</td></tr>
<tr><td style="height:3px;background:#C9A45C"></td></tr>
<tr><td style="padding:28px">
<h1 style="font-size:20px;margin:0 0 16px;color:#142B4A">${escapeHtml(title)}</h1>
${bodyHtml}
</td></tr>
<tr><td style="padding:16px 28px;background:#f6f4ee;font-size:12px;color:#6b7280">You are receiving this email because of an enquiry or booking made on our website.</td></tr>
</table></td></tr></table></body></html>`;
}

export function rowsHtml(rows: [string, string | null | undefined][]) {
  return `<table cellpadding="6" cellspacing="0" style="border-collapse:collapse;width:100%;font-size:14px">${rows
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="color:#6b7280;width:38%;vertical-align:top;border-bottom:1px solid #f0ede5">${escapeHtml(k)}</td><td style="border-bottom:1px solid #f0ede5;white-space:pre-wrap">${escapeHtml(String(v))}</td></tr>`,
    )
    .join("")}</table>`;
}
