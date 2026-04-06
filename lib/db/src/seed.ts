import { db } from "./index";
import {
  usersTable, appsTable, tasksTable, budgetsTable, expensesTable,
  resourcesTable, allocationsTable, metricsTable, alertsTable,
  risksTable, notificationsTable, auditLogsTable
} from "./schema";

async function seed() {
  console.log("Seeding database...");

  // Users
  const [alice, bob, carol] = await db.insert(usersTable).values([
    { name: "Alice Chen", email: "alice@example.com", role: "admin", department: "Engineering" },
    { name: "Bob Smith", email: "bob@example.com", role: "manager", department: "Product" },
    { name: "Carol Davis", email: "carol@example.com", role: "developer", department: "Engineering" },
  ]).returning();
  console.log("Users seeded");

  // Apps
  const [paymentsApp, mobileApp, internalApp] = await db.insert(appsTable).values([
    {
      name: "PayStream SaaS", description: "B2B payment automation platform",
      type: "saas", status: "active", platform: "web",
      techStack: "React, Node.js, PostgreSQL, Stripe",
      ownerId: alice.id, startDate: "2024-01-15", launchDate: "2024-06-01",
      mrr: "18500.00", users: 342, complexityScore: 8,
    },
    {
      name: "FieldOps Mobile", description: "Field service management iOS/Android app",
      type: "mobile", status: "active", platform: "both",
      techStack: "React Native, Expo, GraphQL",
      ownerId: bob.id, startDate: "2024-03-01", launchDate: "2024-09-15",
      mrr: "7200.00", users: 1250, complexityScore: 7,
    },
    {
      name: "Analytics Hub", description: "Internal reporting and dashboards",
      type: "internal", status: "maintenance", platform: "web",
      techStack: "Python, FastAPI, React, Recharts",
      ownerId: carol.id, startDate: "2023-08-01", launchDate: "2023-11-01",
      mrr: null, users: 45, complexityScore: 5,
    },
  ]).returning();
  console.log("Apps seeded");

  // Tasks
  await db.insert(tasksTable).values([
    {
      title: "Implement Stripe Connect", appId: paymentsApp.id, assigneeId: alice.id,
      status: "done", priority: "high",
      startDate: "2024-03-01", dueDate: "2024-03-15",
      estimatedHours: "40", loggedHours: "38",
      dependsOn: "[]",
    },
    {
      title: "Offline mode sync", appId: mobileApp.id, assigneeId: carol.id,
      status: "in_progress", priority: "high",
      startDate: "2024-04-01", dueDate: "2024-04-20",
      estimatedHours: "32", loggedHours: "18",
      dependsOn: "[]",
    },
    {
      title: "Dashboard performance audit", appId: internalApp.id, assigneeId: bob.id,
      status: "todo", priority: "medium",
      startDate: "2024-05-01", dueDate: "2024-05-10",
      estimatedHours: "16", loggedHours: "0",
      dependsOn: "[]",
    },
  ]);
  console.log("Tasks seeded");

  // Budgets
  const [budget1, budget2] = await db.insert(budgetsTable).values([
    {
      appId: paymentsApp.id, name: "PayStream Q1 Dev", category: "development",
      allocated: "50000.00", spent: "42000.00", period: "2024-01",
    },
    {
      appId: mobileApp.id, name: "FieldOps Infra", category: "infrastructure",
      allocated: "18000.00", spent: "9500.00", period: "2024-04",
    },
  ]).returning();
  console.log("Budgets seeded");

  // Expenses
  await db.insert(expensesTable).values([
    {
      appId: paymentsApp.id, budgetId: budget1.id,
      title: "AWS EC2 Reserved Instances", amount: "3200.00",
      category: "infrastructure", vendor: "AWS", date: "2024-03-15",
    },
    {
      appId: mobileApp.id, budgetId: budget2.id,
      title: "Expo EAS Build", amount: "499.00",
      category: "infrastructure", vendor: "Expo", date: "2024-04-01",
    },
    {
      appId: paymentsApp.id,
      title: "UI Design Contractor", amount: "4500.00",
      category: "development", vendor: "Freelancer", date: "2024-02-20",
    },
  ]);
  console.log("Expenses seeded");

  // Resources
  const [dev1, dev2] = await db.insert(resourcesTable).values([
    {
      name: "Alice Chen", role: "Full-Stack Engineer", email: "alice@example.com",
      department: "Engineering", skills: "React, Node.js, PostgreSQL",
      availabilityPercent: 100, hourlyRate: "125.00",
    },
    {
      name: "Carol Davis", role: "Mobile Developer", email: "carol@example.com",
      department: "Engineering", skills: "React Native, Expo, TypeScript",
      availabilityPercent: 100, hourlyRate: "110.00",
    },
  ]).returning();
  console.log("Resources seeded");

  // Allocations
  await db.insert(allocationsTable).values([
    {
      resourceId: dev1.id, appId: paymentsApp.id,
      allocationPercent: 60, role: "Tech Lead",
    },
    {
      resourceId: dev1.id, appId: internalApp.id,
      allocationPercent: 40, role: "Senior Dev",
    },
    {
      resourceId: dev2.id, appId: mobileApp.id,
      allocationPercent: 80, role: "Lead Mobile Dev",
    },
  ]);
  console.log("Allocations seeded");

  // Metrics
  const now = new Date();
  const metrics = [];
  for (let i = 30; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    metrics.push({ appId: paymentsApp.id, metricType: "uptime", value: `${(99 + Math.random() * 0.9).toFixed(2)}`, unit: "percent", recordedAt: d });
    metrics.push({ appId: mobileApp.id, metricType: "cpu", value: `${(35 + Math.random() * 20).toFixed(1)}`, unit: "percent", recordedAt: d });
  }
  await db.insert(metricsTable).values(metrics);
  console.log("Metrics seeded");

  // Alerts
  await db.insert(alertsTable).values([
    {
      appId: paymentsApp.id, title: "Payment processor latency spike",
      description: "P99 latency exceeded 2s for 5 minutes",
      severity: "warning", type: "performance", resolved: false,
    },
    {
      appId: mobileApp.id, title: "Push notification delivery < 90%",
      description: "FCM delivery rate dropped below threshold",
      severity: "critical", type: "performance", resolved: false,
    },
    {
      appId: internalApp.id, title: "DB query timeout detected",
      description: "Analytics query running >30s",
      severity: "info", type: "performance", resolved: true, resolvedAt: new Date(),
    },
  ]);
  console.log("Alerts seeded");

  // Risks
  await db.insert(risksTable).values([
    {
      appId: paymentsApp.id, title: "PCI DSS compliance gap",
      description: "Tokenization library needs upgrade before audit",
      category: "compliance", severity: "critical",
      probability: 3, impact: 5, status: "mitigating",
      mitigation: "Upgrading to latest stripe-js with automatic token handling",
      owner: "Alice Chen",
    },
    {
      appId: mobileApp.id, title: "Single developer dependency",
      description: "Only one person knows the offline sync module",
      category: "operational", severity: "high",
      probability: 4, impact: 4, status: "identified",
      mitigation: "Knowledge transfer sessions planned for Q2",
      owner: "Bob Smith",
    },
    {
      appId: internalApp.id, title: "Legacy Python 3.9 EOL",
      description: "Analytics hub uses Python 3.9 reaching EOL",
      category: "technical", severity: "medium",
      probability: 2, impact: 3, status: "accepted",
      mitigation: "Upgrade planned in next maintenance window",
      owner: "Carol Davis",
    },
  ]);
  console.log("Risks seeded");

  // Notifications
  await db.insert(notificationsTable).values([
    {
      title: "Critical alert: Push notifications degraded",
      message: "FieldOps Mobile push notification delivery dropped below 90%",
      type: "alert", read: false, relatedEntity: "alert", relatedEntityId: 2,
    },
    {
      title: "Budget threshold exceeded",
      message: "PayStream Q1 Dev budget is 84% utilized",
      type: "budget", read: false, relatedEntity: "budget",
    },
    {
      title: "New risk identified",
      message: "PCI DSS compliance gap added to PayStream risk register",
      type: "risk", read: true, relatedEntity: "risk",
    },
  ]);
  console.log("Notifications seeded");

  // Audit Logs
  await db.insert(auditLogsTable).values([
    {
      userId: alice.id, action: "create", entity: "app",
      entityId: paymentsApp.id, details: "Created PayStream SaaS application",
      ipAddress: "192.168.1.10",
    },
    {
      userId: bob.id, action: "update", entity: "budget",
      entityId: budget1.id, details: "Increased Q1 dev budget allocation",
      ipAddress: "192.168.1.20",
    },
    {
      userId: carol.id, action: "create", entity: "task",
      details: "Created offline sync task for FieldOps Mobile",
      ipAddress: "192.168.1.30",
    },
  ]);
  console.log("Audit logs seeded");

  console.log("Seeding complete!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
