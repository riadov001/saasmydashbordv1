import { useState, useEffect } from "react";
import { Mail, Save, Send, Settings2, Bell, AlertTriangle, DollarSign, Users, Activity, CheckCircle, XCircle } from "lucide-react";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "").replace("/saas-portfolio", "") || "";

async function apiRequest(method: string, path: string, body?: unknown) {
  const token = localStorage.getItem("saas_token");
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return fetch(`${API_BASE}${path}`, {
    method,
    credentials: "include",
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
}

interface EmailSettingsData {
  enabled: string;
  from_name: string;
  from_email: string;
  notify_task_assigned: string;
  notify_budget_alert: string;
  notify_risk_created: string;
  notify_app_incident: string;
  notify_user_created: string;
  notify_daily_report: string;
  daily_report_hour: string;
}

export default function EmailSettings() {
  const [settings, setSettings] = useState<EmailSettingsData>({
    enabled: "true",
    from_name: "MyDashboard",
    from_email: "noreply@mydashboard.app",
    notify_task_assigned: "true",
    notify_budget_alert: "true",
    notify_risk_created: "true",
    notify_app_incident: "true",
    notify_user_created: "true",
    notify_daily_report: "false",
    daily_report_hour: "8",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [testLoading, setTestLoading] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  function showToast(type: "success" | "error", message: string) {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }

  useEffect(() => {
    apiRequest("GET", "/api/email-settings")
      .then(r => r.json())
      .then(data => { if (data.settings) setSettings(prev => ({ ...prev, ...data.settings })); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      const res = await apiRequest("PUT", "/api/email-settings", { settings });
      if (res.ok) showToast("success", "Paramètres sauvegardés avec succès");
      else showToast("error", "Erreur lors de la sauvegarde");
    } catch {
      showToast("error", "Erreur réseau");
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    if (!testEmail) return;
    setTestLoading(true);
    try {
      const res = await apiRequest("POST", "/api/email-settings/test", { email: testEmail });
      const data = await res.json();
      if (res.ok) showToast("success", data.message || "Email de test envoyé !");
      else showToast("error", data.error || "Échec envoi email");
    } catch {
      showToast("error", "Erreur réseau");
    } finally {
      setTestLoading(false);
    }
  }

  function toggle(key: keyof EmailSettingsData) {
    setSettings(prev => ({ ...prev, [key]: prev[key] === "true" ? "false" : "true" }));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-red-600/30 border-t-red-600 rounded-full animate-spin" />
      </div>
    );
  }

  const triggers = [
    { key: "notify_task_assigned" as const, label: "Assignation de tâche", desc: "Email envoyé lors de l'assignation d'une tâche à un utilisateur", icon: Bell },
    { key: "notify_budget_alert" as const, label: "Alerte budget", desc: "Email envoyé quand un budget dépasse 80% de consommation", icon: DollarSign },
    { key: "notify_risk_created" as const, label: "Nouveau risque", desc: "Email envoyé à la création d'un risque de sévérité haute ou critique", icon: AlertTriangle },
    { key: "notify_app_incident" as const, label: "Incident applicatif", desc: "Email envoyé quand une application passe en statut d'incident", icon: Activity },
    { key: "notify_user_created" as const, label: "Nouveau compte créé", desc: "Email envoyé aux admins à la création d'un nouveau compte", icon: Users },
    { key: "notify_daily_report" as const, label: "Rapport quotidien", desc: "Résumé journalier envoyé automatiquement (heure configurable)", icon: Mail },
  ];

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border text-sm font-medium transition-all ${
          toast.type === "success"
            ? "bg-green-900/90 border-green-700/50 text-green-300"
            : "bg-red-900/90 border-red-700/50 text-red-300"
        }`}>
          {toast.type === "success" ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
            <Settings2 className="w-6 h-6 text-red-500" />
            Email & Notifications
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Configuration des notifications automatiques par email via Resend
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-colors shadow shadow-red-900/30"
        >
          {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
          Sauvegarder
        </button>
      </div>

      {/* Global switch */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-semibold text-foreground">Notifications email actives</p>
            <p className="text-sm text-muted-foreground mt-0.5">Activer ou désactiver globalement tous les emails automatiques</p>
          </div>
          <button
            onClick={() => toggle("enabled")}
            className={`relative w-12 h-6 rounded-full transition-colors ${settings.enabled === "true" ? "bg-red-600" : "bg-neutral-700"}`}
          >
            <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${settings.enabled === "true" ? "translate-x-7" : "translate-x-1"}`} />
          </button>
        </div>
      </div>

      {/* Sender config */}
      <div className="bg-card border border-card-border rounded-xl p-5 space-y-4">
        <h2 className="font-semibold text-foreground flex items-center gap-2">
          <Mail className="w-4 h-4 text-red-500" />
          Configuration expéditeur
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1.5">Nom de l'expéditeur</label>
            <input
              type="text"
              value={settings.from_name}
              onChange={e => setSettings(prev => ({ ...prev, from_name: e.target.value }))}
              className="w-full bg-muted border border-border rounded-lg px-3 py-2.5 text-foreground text-sm focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600/30 transition-colors"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1.5">Email expéditeur</label>
            <input
              type="email"
              value={settings.from_email}
              onChange={e => setSettings(prev => ({ ...prev, from_email: e.target.value }))}
              className="w-full bg-muted border border-border rounded-lg px-3 py-2.5 text-foreground text-sm focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600/30 transition-colors"
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">⚠ L'adresse email expéditeur doit être vérifiée dans votre compte Resend (domaine ou adresse autorisée).</p>
      </div>

      {/* Triggers */}
      <div className="bg-card border border-card-border rounded-xl p-5 space-y-4">
        <h2 className="font-semibold text-foreground flex items-center gap-2">
          <Bell className="w-4 h-4 text-red-500" />
          Déclencheurs de notification
        </h2>
        <div className="space-y-3">
          {triggers.map(({ key, label, desc, icon: Icon }) => (
            <div key={key} className="flex items-center justify-between py-3 border-b border-border last:border-0">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-red-600/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-red-500" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                  {key === "notify_daily_report" && settings.notify_daily_report === "true" && (
                    <div className="mt-2 flex items-center gap-2">
                      <label className="text-xs text-muted-foreground">Heure d'envoi :</label>
                      <select
                        value={settings.daily_report_hour}
                        onChange={e => setSettings(prev => ({ ...prev, daily_report_hour: e.target.value }))}
                        className="bg-muted border border-border rounded px-2 py-0.5 text-xs text-foreground focus:outline-none focus:border-red-600"
                      >
                        {Array.from({ length: 24 }, (_, i) => (
                          <option key={i} value={String(i)}>{String(i).padStart(2, "0")}:00</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>
              <button
                onClick={() => toggle(key)}
                disabled={settings.enabled === "false"}
                className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 disabled:opacity-40 ${settings[key] === "true" ? "bg-red-600" : "bg-neutral-700"}`}
              >
                <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${settings[key] === "true" ? "translate-x-6" : "translate-x-1"}`} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Test email */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <h2 className="font-semibold text-foreground flex items-center gap-2 mb-4">
          <Send className="w-4 h-4 text-red-500" />
          Envoyer un email de test
        </h2>
        <div className="flex gap-3">
          <input
            type="email"
            value={testEmail}
            onChange={e => setTestEmail(e.target.value)}
            placeholder="votre@email.com"
            className="flex-1 bg-muted border border-border rounded-lg px-3 py-2.5 text-foreground text-sm placeholder-muted-foreground focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600/30 transition-colors"
          />
          <button
            onClick={handleTest}
            disabled={!testEmail || testLoading}
            className="flex items-center gap-2 px-4 py-2.5 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg border border-neutral-700 transition-colors"
          >
            {testLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send className="w-4 h-4" />}
            Tester
          </button>
        </div>
        <p className="text-xs text-muted-foreground mt-2">Un email de démonstration sera envoyé à l'adresse indiquée pour valider la configuration Resend.</p>
      </div>
    </div>
  );
}
