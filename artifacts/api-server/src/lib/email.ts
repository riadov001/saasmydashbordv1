import { pool } from "@workspace/db";
import { getUncachableResendClient } from './resend';

export async function getEmailSettings(): Promise<Record<string, string>> {
  const result = await pool.query('SELECT key, value FROM email_settings');
  const settings: Record<string, string> = {};
  for (const row of result.rows) {
    settings[row.key] = row.value;
  }
  return settings;
}

export async function isEmailEnabled(trigger: string): Promise<{ enabled: boolean; settings: Record<string, string> }> {
  const settings = await getEmailSettings();
  const globalEnabled = settings['enabled'] === 'true';
  const triggerEnabled = settings[trigger] !== 'false';
  return { enabled: globalEnabled && triggerEnabled, settings };
}

interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  trigger: string;
}

export async function sendEmail({ to, subject, html, trigger }: SendEmailOptions): Promise<boolean> {
  try {
    const { enabled, settings } = await isEmailEnabled(trigger);
    if (!enabled) return false;

    const fromName = settings['from_name'] || 'MyDashboard';
    const fromEmail = settings['from_email'] || 'noreply@mydashboard.app';

    const client = await getUncachableResendClient();
    const result = await client.emails.send({
      from: `${fromName} <${fromEmail}>`,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
    });
    console.log('Email sent:', result);
    return true;
  } catch (err) {
    console.error('Email send error:', err);
    return false;
  }
}

function baseLayout(content: string, title: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#141414;border:1px solid #2a2a2a;border-radius:8px;overflow:hidden;">
        <tr>
          <td style="background:#cc0000;padding:24px 32px;">
            <span style="color:#fff;font-size:22px;font-weight:700;letter-spacing:1px;">&#9632; MyDashboard</span>
            <span style="color:rgba(255,255,255,0.7);font-size:13px;display:block;margin-top:2px;">Supervision &amp; Management Platform</span>
          </td>
        </tr>
        <tr>
          <td style="padding:32px;">
            ${content}
          </td>
        </tr>
        <tr>
          <td style="background:#0a0a0a;padding:16px 32px;text-align:center;">
            <span style="color:#555;font-size:12px;">© ${new Date().getFullYear()} MyDashboard · MyToolsGroup</span>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

const labelStyle = 'color:#999;font-size:12px;text-transform:uppercase;letter-spacing:1px;';
const valueStyle = 'color:#eee;font-size:15px;margin-top:4px;';
const titleStyle = 'color:#fff;font-size:20px;font-weight:600;margin:0 0 16px 0;';
const textStyle = 'color:#ccc;font-size:14px;line-height:1.6;margin:0 0 12px 0;';
const badgeRed = 'background:#cc0000;color:#fff;padding:3px 10px;border-radius:4px;font-size:12px;font-weight:600;';
const divider = '<hr style="border:none;border-top:1px solid #2a2a2a;margin:20px 0;" />';

export function buildTaskAssignedEmail(data: { taskTitle: string; taskDescription: string; assigneeName: string; assignerName: string; status: string; priority: string }) {
  const content = `
    <p style="${titleStyle}">Tâche assignée</p>
    <p style="${textStyle}">Bonjour <strong style="color:#fff;">${data.assigneeName}</strong>,</p>
    <p style="${textStyle}"><strong style="color:#fff;">${data.assignerName}</strong> vous a assigné une nouvelle tâche :</p>
    ${divider}
    <p style="${labelStyle}">Titre</p>
    <p style="${valueStyle}">${data.taskTitle}</p>
    <p style="${labelStyle}">Description</p>
    <p style="${valueStyle}">${data.taskDescription || '—'}</p>
    <p style="${labelStyle}">Statut · Priorité</p>
    <p style="${valueStyle}"><span style="${badgeRed}">${data.status}</span> &nbsp; ${data.priority}</p>
    ${divider}
    <p style="${textStyle}">Connectez-vous à MyDashboard pour gérer cette tâche.</p>
  `;
  return baseLayout(content, 'Nouvelle tâche assignée');
}

export function buildBudgetAlertEmail(data: { appName: string; spent: number; budget: number; percent: number }) {
  const content = `
    <p style="${titleStyle}">⚠ Alerte budget dépassée</p>
    <p style="${textStyle}">Le budget de <strong style="color:#fff;">${data.appName}</strong> a atteint <span style="${badgeRed}">${data.percent}%</span></p>
    ${divider}
    <p style="${labelStyle}">Dépensé</p>
    <p style="${valueStyle}">${data.spent.toLocaleString('fr-FR')} €</p>
    <p style="${labelStyle}">Budget total</p>
    <p style="${valueStyle}">${data.budget.toLocaleString('fr-FR')} €</p>
  `;
  return baseLayout(content, 'Alerte budget');
}

export function buildRiskAlertEmail(data: { riskTitle: string; severity: string; appName: string; description: string }) {
  const content = `
    <p style="${titleStyle}">Nouveau risque détecté</p>
    <p style="${textStyle}">Risque de sévérité <span style="${badgeRed}">${data.severity}</span> pour <strong style="color:#fff;">${data.appName}</strong>.</p>
    ${divider}
    <p style="${labelStyle}">Risque</p>
    <p style="${valueStyle}">${data.riskTitle}</p>
    <p style="${labelStyle}">Description</p>
    <p style="${valueStyle}">${data.description || '—'}</p>
  `;
  return baseLayout(content, 'Alerte risque');
}

export function buildUserCreatedEmail(data: { userName: string; email: string; role: string; createdBy: string }) {
  const content = `
    <p style="${titleStyle}">Nouveau compte créé</p>
    <p style="${textStyle}">Compte créé par <strong style="color:#fff;">${data.createdBy}</strong> :</p>
    ${divider}
    <p style="${labelStyle}">Nom</p>
    <p style="${valueStyle}">${data.userName}</p>
    <p style="${labelStyle}">Email</p>
    <p style="${valueStyle}">${data.email}</p>
    <p style="${labelStyle}">Rôle</p>
    <p style="${valueStyle}"><span style="${badgeRed}">${data.role}</span></p>
  `;
  return baseLayout(content, 'Nouveau compte créé');
}

export function buildIncidentEmail(data: { appName: string; status: string; description: string }) {
  const content = `
    <p style="${titleStyle}">🔴 Incident applicatif</p>
    <p style="${textStyle}"><strong style="color:#fff;">${data.appName}</strong> — statut <span style="${badgeRed}">${data.status}</span></p>
    ${divider}
    <p style="${labelStyle}">Description</p>
    <p style="${valueStyle}">${data.description || '—'}</p>
  `;
  return baseLayout(content, 'Incident applicatif');
}
