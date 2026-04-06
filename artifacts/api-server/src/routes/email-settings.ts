import { Router } from 'express';
import { pool } from '@workspace/db';
import { requireAuth, requireRole } from '../auth';
import { sendEmail, buildTaskAssignedEmail } from '../lib/email';

const router = Router();

router.get('/', requireAuth, requireRole(80), async (req, res) => {
  try {
    const result = await pool.query('SELECT key, value FROM email_settings ORDER BY key');
    const settings: Record<string, string> = {};
    for (const row of result.rows) {
      settings[row.key] = row.value;
    }
    res.json({ settings });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch email settings' });
  }
});

router.put('/', requireAuth, requireRole(80), async (req, res) => {
  try {
    const { settings } = req.body as { settings: Record<string, string> };
    if (!settings || typeof settings !== 'object') {
      return res.status(400).json({ error: 'Invalid settings' });
    }
    for (const [key, value] of Object.entries(settings)) {
      await pool.query(
        'INSERT INTO email_settings (key, value, updated_at) VALUES ($1, $2, NOW()) ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = NOW()',
        [key, String(value)]
      );
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update email settings' });
  }
});

router.post('/test', requireAuth, requireRole(80), async (req, res) => {
  try {
    const { email } = req.body as { email: string };
    if (!email) return res.status(400).json({ error: 'Email required' });

    const html = buildTaskAssignedEmail({
      taskTitle: 'Tâche de test MyDashboard',
      taskDescription: 'Ceci est un email de test envoyé depuis la configuration des notifications.',
      assigneeName: 'Administrateur',
      assignerName: 'Système MyDashboard',
      status: 'todo',
      priority: 'medium',
    });

    const sent = await sendEmail({
      to: email,
      subject: '✅ Test email MyDashboard',
      html,
      trigger: 'enabled',
    });

    if (sent) {
      res.json({ success: true, message: `Email de test envoyé à ${email}` });
    } else {
      res.status(500).json({ error: 'Échec envoi email. Vérifiez la configuration Resend.' });
    }
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
