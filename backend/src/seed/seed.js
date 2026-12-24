/**
 * Idempotent demo seed for Development Flow.
 * Usage: npm run seed
 * Optional: SEED_RESET=true npm run seed  (wipes previous seed-tagged data first)
 */
const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Service = require('../models/Service');
const Incident = require('../models/Incident');
const Comment = require('../models/Comment');
const ActivityLog = require('../models/ActivityLog');
const { logActivity } = require('../services/activityService');

const DEMO_USERS = [
  {
    name: 'Alex Admin',
    email: 'admin@Development Flow.local',
    password: 'Admin123!',
    role: 'admin',
  },
  {
    name: 'Sam Engineer',
    email: 'engineer1@Development Flow.local',
    password: 'Engineer123!',
    role: 'engineer',
  },
  {
    name: 'Jordan Engineer',
    email: 'engineer2@Development Flow.local',
    password: 'Engineer123!',
    role: 'engineer',
  },
];

const DEMO_SERVICES = [
  { name: 'API Gateway', description: 'Public edge API gateway', status: 'operational' },
  { name: 'Auth Service', description: 'Authentication and session service', status: 'degraded' },
  { name: 'Payments API', description: 'Checkout and billing workflows', status: 'operational' },
  { name: 'Notification Worker', description: 'Email and push delivery worker', status: 'outage' },
  { name: 'Analytics Pipeline', description: 'Event ingestion and reporting', status: 'operational' },
];

function hoursFromNow(hours) {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

async function upsertUsers() {
  const users = {};
  for (const demo of DEMO_USERS) {
    let user = await User.findOne({ email: demo.email }).select('+password');
    if (!user) {
      user = await User.create(demo);
    } else {
      user.name = demo.name;
      user.role = demo.role;
      user.password = demo.password;
      await user.save();
    }
    users[demo.email] = user;
  }
  return users;
}

async function upsertServices() {
  const services = {};
  for (const demo of DEMO_SERVICES) {
    let service = await Service.findOne({ name: demo.name });
    if (!service) {
      service = await Service.create(demo);
    } else {
      service.description = demo.description;
      service.status = demo.status;
      await service.save();
    }
    services[demo.name] = service;
  }
  return services;
}

async function clearSeedIncidents() {
  const seeded = await Incident.find({ isSeedData: true }).select('_id');
  const ids = seeded.map((i) => i._id);
  if (ids.length) {
    await Comment.deleteMany({ incident: { $in: ids } });
    await ActivityLog.deleteMany({ incident: { $in: ids } });
    await Incident.deleteMany({ _id: { $in: ids } });
  }
}

async function createIncidents(users, services) {
  const admin = users['admin@Development Flow.local'];
  const eng1 = users['engineer1@Development Flow.local'];
  const eng2 = users['engineer2@Development Flow.local'];

  const specs = [
    {
      title: 'Elevated 5xx on API Gateway',
      description: 'Customers report intermittent 502 responses through the public gateway.',
      severity: 'critical',
      status: 'investigating',
      reporter: admin,
      assignee: eng1,
      service: services['API Gateway'],
      slaDeadline: hoursAgo(2),
      comments: ['Checking upstream health checks', 'Latency spike correlates with deploy 1.4.2'],
    },
    {
      title: 'Auth token refresh failures',
      description: 'Mobile clients cannot refresh JWT tokens after 15 minutes.',
      severity: 'high',
      status: 'open',
      reporter: eng1,
      assignee: eng2,
      service: services['Auth Service'],
      slaDeadline: hoursFromNow(4),
      comments: ['Reproduced on staging with expired refresh tokens'],
    },
    {
      title: 'Payment webhook timeouts',
      description: 'Stripe webhooks timing out after 30s causing duplicate charges risk.',
      severity: 'high',
      status: 'investigating',
      reporter: eng2,
      assignee: eng1,
      service: services['Payments API'],
      slaDeadline: hoursFromNow(8),
      comments: ['Queue depth is elevated', 'Temporary retry backoff increased'],
    },
    {
      title: 'Notification worker crash loop',
      description: 'Worker pods restarting due to unhandled Redis connection errors.',
      severity: 'critical',
      status: 'open',
      reporter: admin,
      assignee: eng2,
      service: services['Notification Worker'],
      slaDeadline: hoursAgo(1),
      comments: ['Redis CPU at 95%', 'Need failover to replica'],
    },
    {
      title: 'Analytics lag exceeding 30 minutes',
      description: 'Dashboard charts show delayed event counts.',
      severity: 'medium',
      status: 'open',
      reporter: eng1,
      assignee: null,
      service: services['Analytics Pipeline'],
      slaDeadline: hoursFromNow(24),
      comments: [],
    },
    {
      title: 'Slow checkout page load',
      description: 'P95 checkout load time above 4 seconds in EU region.',
      severity: 'medium',
      status: 'investigating',
      reporter: eng2,
      assignee: eng1,
      service: services['Payments API'],
      slaDeadline: hoursFromNow(12),
      comments: ['CDN cache miss rate increased'],
    },
    {
      title: 'Password reset emails delayed',
      description: 'Reset emails arriving 10+ minutes late.',
      severity: 'low',
      status: 'resolved',
      reporter: eng1,
      assignee: eng2,
      service: services['Notification Worker'],
      slaDeadline: hoursFromNow(48),
      resolutionSummary: 'SMTP provider rate limit lifted and queue drained.',
      rootCause: 'Provider throttling during peak send window.',
      correctiveActions: 'Added alert on queue age > 5 minutes.',
      resolvedAt: hoursAgo(3),
      comments: ['Confirmed emails delivering within 30s'],
    },
    {
      title: 'Incorrect MFA challenge on SSO',
      description: 'Some SSO users prompted for MFA twice.',
      severity: 'medium',
      status: 'closed',
      reporter: admin,
      assignee: eng1,
      service: services['Auth Service'],
      slaDeadline: hoursAgo(20),
      resolutionSummary: 'Duplicate challenge caused by stale session cookie.',
      rootCause: 'Cookie path mismatch between apps.',
      correctiveActions: 'Aligned cookie domains and added regression test.',
      resolvedAt: hoursAgo(10),
      comments: ['Issue no longer reproducible'],
    },
    {
      title: 'Gateway rate limit false positives',
      description: 'Legitimate partner traffic blocked by WAF rules.',
      severity: 'high',
      status: 'open',
      reporter: eng2,
      assignee: admin,
      service: services['API Gateway'],
      slaDeadline: hoursFromNow(6),
      comments: ['Allowlist request submitted'],
    },
    {
      title: 'Billing invoice PDF generation errors',
      description: 'PDF worker returns 500 for invoices over 50 line items.',
      severity: 'low',
      status: 'investigating',
      reporter: eng1,
      assignee: eng2,
      service: services['Payments API'],
      slaDeadline: hoursFromNow(36),
      comments: ['Memory limit looks tight for large invoices'],
    },
    {
      title: 'Event schema drift in analytics',
      description: 'New client version sends unexpected properties breaking parsers.',
      severity: 'medium',
      status: 'open',
      reporter: admin,
      assignee: eng1,
      service: services['Analytics Pipeline'],
      slaDeadline: hoursAgo(5),
      comments: ['Need tolerant parser for unknown fields'],
    },
    {
      title: 'Intermittent CORS failures on staging',
      description: 'Staging SPA blocked by CORS after CLIENT_URL change.',
      severity: 'low',
      status: 'resolved',
      reporter: eng2,
      assignee: admin,
      service: services['API Gateway'],
      slaDeadline: hoursFromNow(72),
      resolutionSummary: 'Updated allowed origins list in gateway config.',
      rootCause: 'Stale CORS allowlist after domain rename.',
      correctiveActions: 'Documented CLIENT_URL sync checklist.',
      resolvedAt: hoursAgo(1),
      comments: ['Verified from staging SPA'],
    },
  ];

  for (const spec of specs) {
    const incident = await Incident.create({
      title: spec.title,
      description: spec.description,
      severity: spec.severity,
      status: spec.status,
      reporter: spec.reporter._id,
      assignee: spec.assignee?._id || null,
      service: spec.service._id,
      slaDeadline: spec.slaDeadline,
      resolutionSummary: spec.resolutionSummary || '',
      rootCause: spec.rootCause || '',
      correctiveActions: spec.correctiveActions || '',
      resolvedAt: spec.resolvedAt || null,
      isSeedData: true,
    });

    await logActivity({
      incidentId: incident._id,
      actorId: spec.reporter._id,
      action: 'created',
      details: `Seed incident "${incident.title}" created`,
    });

    if (spec.assignee) {
      await logActivity({
        incidentId: incident._id,
        actorId: spec.reporter._id,
        action: 'assigned',
        details: `Assigned to ${spec.assignee.name}`,
      });
    }

    if (spec.status === 'resolved' || spec.status === 'closed') {
      await logActivity({
        incidentId: incident._id,
        actorId: spec.assignee?._id || spec.reporter._id,
        action: spec.status === 'resolved' ? 'resolved' : 'closed',
        details: `Seed marked as ${spec.status}`,
      });
    }

    for (const body of spec.comments) {
      const author = spec.assignee || spec.reporter;
      await Comment.create({
        incident: incident._id,
        author: author._id,
        body,
      });
      await logActivity({
        incidentId: incident._id,
        actorId: author._id,
        action: 'comment_added',
        details: 'Seed investigation note added',
      });
    }
  }
}

async function seed() {
  if (env.nodeEnv === 'production') {
    console.error('Refusing to run seed in production.');
    console.error('Demo accounts and predictable passwords must never be loaded into production.');
    process.exit(1);
  }

  if (!env.mongoUri || env.mongoUri.includes('your_mongodb_atlas_connection_string')) {
    console.error('MONGODB_URI is missing or still a placeholder.');
    console.error('Set a real Atlas connection string in backend/.env before seeding.');
    process.exit(1);
  }

  await connectDB();

  try {
    console.log('Seeding Development Flow demo data for a development database...');
    console.log(`Environment: ${env.nodeEnv}`);

    const users = await upsertUsers();
    console.log(`Demo users ready: ${Object.keys(users).length}`);

    const services = await upsertServices();
    console.log(`Demo services ready: ${Object.keys(services).length}`);

    const existingSeedCount = await Incident.countDocuments({ isSeedData: true });
    if (env.seedReset || existingSeedCount === 0) {
      if (env.seedReset && existingSeedCount > 0) {
        console.log('SEED_RESET=true — clearing previous seed incidents...');
        await clearSeedIncidents();
      }
      await createIncidents(users, services);
      const created = await Incident.countDocuments({ isSeedData: true });
      console.log(`Created ${created} demo incidents (with comments and activity logs).`);
    } else {
      console.log(`Found ${existingSeedCount} existing seed incidents — skipping incident recreate.`);
      console.log('Set SEED_RESET=true to wipe and recreate seed incidents.');
    }

    console.log('\n--- Development-only demo accounts ---');
    console.log('Do NOT use these credentials in production.');
    console.log('  admin@Development Flow.local / Admin123!     (admin)');
    console.log('  engineer1@Development Flow.local / Engineer123! (engineer)');
    console.log('  engineer2@Development Flow.local / Engineer123! (engineer)');
    console.log('\nFresh Atlas setup tip: seed before registering random users so services exist.');
    console.log('Seed completed successfully.');
  } finally {
    await disconnectDB();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
