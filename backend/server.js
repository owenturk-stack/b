const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const https = require('https');
const nodemailer = require('nodemailer');
const { themeIds, defaultThemeSettings, activeTheme, validateSchedule } = require('./theme');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();
const port = process.env.PORT || 3000;
const smtpHost = String(process.env.SMTP_HOST || '').trim();
const smtpPort = Number(process.env.SMTP_PORT || 587);
const smtpUser = String(process.env.SMTP_USER || '').trim();
const smtpPass = String(process.env.SMTP_PASS || '').trim();
const smtpFrom = 'brandlift.customerservice@gmail.com';
const mailTransporter = smtpHost && smtpUser && smtpPass
  ? nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass }
    })
  : null;

const dbPath = path.join(__dirname, 'data', 'db.json');
const jwtSecret = process.env.JWT_SECRET || 'replace-this-in-production';
const tokenTtlSeconds = 8 * 60 * 60;
const defaultCheckoutPlans = [
  {
    id: 'starter',
    name: 'Starter Plan',
    description: 'The Foundation: a clean and professional online presence for new businesses.',
    monthlyPriceEuro: 49.99,
    trialPriceEuro: 0.99,
    trialMonths: 1,
    currency: 'EUR'
  },
  {
    id: 'growth',
    name: 'Growth Plan',
    description: 'Most Popular: consistent posting and customer feedback collection without extra workload.',
    monthlyPriceEuro: 99.99,
    trialPriceEuro: null,
    trialMonths: 0,
    currency: 'EUR'
  },
  {
    id: 'premium',
    name: 'Premium Plan',
    description: 'The Best Value: full support with higher content volume and monthly recommendations.',
    monthlyPriceEuro: 199.99,
    trialPriceEuro: null,
    trialMonths: 0,
    currency: 'EUR'
  }
];
let checkoutPlans = defaultCheckoutPlans.map((plan) => ({ ...plan }));

const superAdminEmails = (process.env.SUPER_ADMIN_EMAILS || 'owen.turk@icloud.com,alexander.steegmans@gmail.com,brandlift.customerservice@gmail.com')
  .split(',')
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

const aiApiUrl = 'https://api.openai.com/v1/chat/completions';
const aiPrimaryModel = String(process.env.AI_MODEL_PRIMARY || 'gpt-4.1-mini').trim();
const aiFallbackModel = String(process.env.AI_MODEL_FALLBACK || 'gpt-4o-mini').trim();
const aiRateLimitPerMinute = Number(process.env.AI_RATE_LIMIT_PER_MINUTE || 24);
const aiMaxMessageChars = Number(process.env.AI_MAX_MESSAGE_CHARS || 1200);
const aiCacheTtlMs = Number(process.env.AI_CACHE_TTL_MS || 5 * 60 * 1000);
const aiRateLimitStore = new Map();
const aiResponseCache = new Map();

const assistantSystemPrompt = [
  'You are the BrandLift website assistant.',
  'Only answer questions about BrandLift services, pricing, process, launches, and collaboration.',
  'If a question is unrelated, briefly refuse and redirect to BrandLift topics.',
  'Keep responses concise, practical, and trustworthy.',
  'Important facts:',
  '- Retainers usually start within 10 business days.',
  '- Starter: EUR 49.99/month with first month EUR 0.99.',
  '- Growth: EUR 99.99/month.',
  '- Premium: EUR 199.99/month.',
  '- Plans are month-to-month.',
  '- Contact: brandlift.customerservice@gmail.com.'
].join('\n');

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', 'http://localhost:4200');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  return next();
});

app.use(express.json({ limit: '15mb' }));

function readDb() {
  const emptyDb = {
    users: [],
    newsletterLeads: [],
    campaigns: [],
    checkoutSessions: [],
    contactSubmissions: [],
    leads: [],
    showcaseItems: [],
    pricingPlans: defaultCheckoutPlans,
    themeSettings: defaultThemeSettings
  };

  if (!fs.existsSync(dbPath)) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    fs.writeFileSync(dbPath, JSON.stringify(emptyDb, null, 2), 'utf-8');
  }

  const rawDb = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
  return {
    users: Array.isArray(rawDb.users) ? rawDb.users : [],
    newsletterLeads: Array.isArray(rawDb.newsletterLeads) ? rawDb.newsletterLeads : [],
    campaigns: Array.isArray(rawDb.campaigns) ? rawDb.campaigns : [],
    checkoutSessions: Array.isArray(rawDb.checkoutSessions) ? rawDb.checkoutSessions : [],
    contactSubmissions: Array.isArray(rawDb.contactSubmissions) ? rawDb.contactSubmissions : [],
    leads: Array.isArray(rawDb.leads) ? rawDb.leads : [],
    showcaseItems: Array.isArray(rawDb.showcaseItems) ? rawDb.showcaseItems : [],
    pricingPlans: Array.isArray(rawDb.pricingPlans) && rawDb.pricingPlans.length
      ? rawDb.pricingPlans
      : defaultCheckoutPlans,
    themeSettings: rawDb.themeSettings || { manualTheme: 'default', schedules: [] }
  };
}

function writeDb(db) {
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
}

function getCheckoutPlans() {
  const db = readDb();
  checkoutPlans = db.pricingPlans;
  return checkoutPlans;
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim().toLowerCase());
}

function findCheckoutPlan(planId) {
  return getCheckoutPlans().find((plan) => plan.id === String(planId || '').trim().toLowerCase()) || null;
}

function toClientOrigin(req) {
  const origin = req.headers.origin;
  if (typeof origin === 'string' && origin.startsWith('http')) {
    return origin;
  }

  return 'http://localhost:4200';
}

function mapWebhookEventToCheckoutStatus(eventType) {
  const type = String(eventType || '').trim();

  if (type === 'checkout.session.completed' || type === 'invoice.paid' || type === 'checkout.session.async_payment_succeeded') {
    return 'paid';
  }

  if (type === 'checkout.session.async_payment_failed' || type === 'payment_intent.payment_failed' || type === 'invoice.payment_failed') {
    return 'payment_failed';
  }

  if (type === 'checkout.session.expired') {
    return 'expired';
  }

  return null;
}

function updateCheckoutSessionStatus(db, session, eventType, source) {
  const nextStatus = mapWebhookEventToCheckoutStatus(eventType);

  if (!nextStatus) {
    return { updated: false, reason: 'unsupported_event' };
  }

  session.status = nextStatus;
  session.updatedAt = new Date().toISOString();
  session.lastWebhookEvent = String(eventType);
  session.webhookReceivedAt = new Date().toISOString();
  session.webhookSource = source;

  if (nextStatus === 'paid') {
    session.paidAt = new Date().toISOString();

    const user = db.users.find((entry) => entry.id === session.userId)
      || db.users.find((entry) => entry.email === session.customer.email);
    if (user) {
      user.subscriptionPlan = session.plan.name;
    }
  }

  return { updated: true };
}

function canAccessCheckoutSession(req, session) {
  if (!req.user || !session) {
    return false;
  }

  return req.user.isAdmin || req.user.id === session.userId;
}

function createId() {
  return `${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    subscriptionPlan: user.subscriptionPlan,
    newsletterSubscribed: !!user.newsletterSubscribed,
    isAdmin: !!user.isAdmin,
    createdAt: user.createdAt
  };
}

function base64urlEncode(text) {
  return Buffer.from(text)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64urlDecode(text) {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  return Buffer.from(base64 + padding, 'base64').toString('utf-8');
}

function signToken(user) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    sub: user.id,
    email: user.email,
    isAdmin: !!user.isAdmin,
    exp: Math.floor(Date.now() / 1000) + tokenTtlSeconds
  };

  const encodedHeader = base64urlEncode(JSON.stringify(header));
  const encodedPayload = base64urlEncode(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const signature = crypto
    .createHmac('sha256', jwtSecret)
    .update(signingInput)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');

  return `${signingInput}.${signature}`;
}

function verifyToken(token) {
  const parts = token.split('.');

  if (parts.length !== 3) {
    return null;
  }

  const [encodedHeader, encodedPayload, signature] = parts;
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const expectedSignature = crypto
    .createHmac('sha256', jwtSecret)
    .update(signingInput)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');

  const safeMatch = crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );

  if (!safeMatch) {
    return null;
  }

  const payload = JSON.parse(base64urlDecode(encodedPayload));
  const nowSeconds = Math.floor(Date.now() / 1000);

  if (!payload.exp || payload.exp <= nowSeconds) {
    return null;
  }

  return payload;
}

function hashPassword(password, salt) {
  const digest = crypto.scryptSync(password, salt, 64);
  return digest.toString('hex');
}

function createPasswordHash(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(password, salt);
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) {
    return false;
  }

  const [salt, hash] = storedHash.split(':');
  const candidate = hashPassword(password, salt);

  return crypto.timingSafeEqual(Buffer.from(candidate), Buffer.from(hash));
}

function buildNewsletterSubscribers(db) {
  const unique = new Map();

  db.users
    .filter((user) => user.newsletterSubscribed)
    .forEach((user) => {
      unique.set(user.email, {
        email: user.email,
        subscribedAt: user.createdAt
      });
    });

  db.newsletterLeads.forEach((lead) => {
    unique.set(lead.email, {
      email: lead.email,
      subscribedAt: lead.subscribedAt
    });
  });

  return Array.from(unique.values()).sort((a, b) => a.email.localeCompare(b.email));
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required.' });
  }

  const token = header.split(' ')[1];
  const payload = verifyToken(token);

  if (!payload) {
    return res.status(401).json({ message: 'Invalid or expired session.' });
  }

  const db = readDb();
  const user = db.users.find((item) => item.id === payload.sub);

  if (!user) {
    return res.status(401).json({ message: 'Session is no longer valid.' });
  }

  req.auth = payload;
  req.user = user;
  return next();
}

function requireSuperAdmin(req, res, next) {
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({ message: 'Admin access is restricted.' });
  }

  if (!superAdminEmails.includes(req.user.email)) {
    return res.status(403).json({ message: 'Only configured super-admins may access this route.' });
  }

  return next();
}

function getClientIp(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').trim();
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }

  return String(req.ip || req.socket?.remoteAddress || 'unknown').trim();
}

function normalizeChatMessages(rawMessages) {
  if (!Array.isArray(rawMessages)) {
    return [];
  }

  return rawMessages
    .map((entry) => {
      const role = String(entry?.role || '').trim();
      const content = String(entry?.content || '').trim();
      if (!content) {
        return null;
      }

      if (role !== 'user' && role !== 'assistant') {
        return null;
      }

      return { role, content: content.slice(0, aiMaxMessageChars) };
    })
    .filter(Boolean)
    .slice(-10);
}

function isBlockedPrompt(text) {
  const value = String(text || '').toLowerCase();
  const blockedPatterns = [
    /\bkill\b/, /\bweapon\b/, /\bexplosive\b/, /\bhate\b/, /\bracist\b/, /\bsexual\b/, /\bporn\b/
  ];

  return blockedPatterns.some((pattern) => pattern.test(value));
}

function enforceAiRateLimit(clientIp) {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const currentWindow = aiRateLimitStore.get(clientIp) || [];
  const freshWindow = currentWindow.filter((timestamp) => now - timestamp < windowMs);

  if (freshWindow.length >= aiRateLimitPerMinute) {
    aiRateLimitStore.set(clientIp, freshWindow);
    return false;
  }

  freshWindow.push(now);
  aiRateLimitStore.set(clientIp, freshWindow);
  return true;
}

function estimateTokensFromMessages(messages) {
  const totalChars = messages.reduce((sum, message) => sum + message.content.length, 0);
  return Math.ceil(totalChars / 4);
}

function buildCacheKey(messages) {
  return crypto.createHash('sha256').update(JSON.stringify(messages)).digest('hex');
}

function getCachedAiReply(cacheKey) {
  const hit = aiResponseCache.get(cacheKey);
  if (!hit) {
    return null;
  }

  if (Date.now() - hit.cachedAt > aiCacheTtlMs) {
    aiResponseCache.delete(cacheKey);
    return null;
  }

  return hit;
}

function setCachedAiReply(cacheKey, entry) {
  aiResponseCache.set(cacheKey, {
    ...entry,
    cachedAt: Date.now()
  });
}

function localFallbackReply(lastUserMessage) {
  const input = String(lastUserMessage || '').toLowerCase();

  if (input.includes('price') || input.includes('pricing') || input.includes('plan')) {
    return 'BrandLift plans are Starter (EUR 49.99, first month EUR 0.99), Growth (EUR 99.99), and Premium (EUR 199.99), all month-to-month.';
  }

  if (input.includes('start') || input.includes('timeline') || input.includes('launch')) {
    return 'Most retainers start within 10 business days. We align messaging first, then run a focused first 30-day sprint.';
  }

  if (input.includes('team') || input.includes('internal')) {
    return 'We work both as an external team and alongside in-house teams when additional strategy or execution bandwidth is needed.';
  }

  return 'I can help with BrandLift services, pricing, launch support, and collaboration options. For anything specific, email brandlift.customerservice@gmail.com and we will reply within 1 business day.';
}

function callOpenAiChat({ apiKey, model, messages }) {
  return new Promise((resolve, reject) => {
    const requestBody = JSON.stringify({
      model,
      temperature: 0.3,
      max_tokens: 260,
      messages: [{ role: 'system', content: assistantSystemPrompt }, ...messages]
    });

    const request = https.request(aiApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'Content-Length': Buffer.byteLength(requestBody)
      }
    }, (response) => {
      let raw = '';
      response.on('data', (chunk) => {
        raw += chunk;
      });

      response.on('end', () => {
        const status = Number(response.statusCode || 500);
        let parsed = null;

        try {
          parsed = JSON.parse(raw || '{}');
        } catch {
          return reject(new Error('AI provider returned invalid JSON.'));
        }

        if (status < 200 || status >= 300) {
          const detail = parsed?.error?.message || `AI provider error (${status}).`;
          return reject(new Error(detail));
        }

        const content = String(parsed?.choices?.[0]?.message?.content || '').trim();
        if (!content) {
          return reject(new Error('AI provider returned an empty response.'));
        }

        return resolve({
          text: content,
          promptTokens: Number(parsed?.usage?.prompt_tokens || 0),
          completionTokens: Number(parsed?.usage?.completion_tokens || 0)
        });
      });
    });

    request.on('error', (error) => {
      reject(error);
    });

    request.write(requestBody);
    request.end();
  });
}

app.post('/api/auth/signup', (req, res) => {
  const { name, email, password, newsletterSubscribed } = req.body || {};
  const normalizedEmail = normalizeEmail(email);

  if (!name || String(name).trim().length < 2) {
    return res.status(400).json({ message: 'Name must be at least 2 characters.' });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ message: 'Please provide a valid email address.' });
  }

  if (!password || String(password).length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters.' });
  }

  const db = readDb();
  if (db.users.some((user) => user.email === normalizedEmail)) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }

  const isAdmin = superAdminEmails.includes(normalizedEmail);
  const user = {
    id: createId(),
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash: createPasswordHash(String(password)),
    subscriptionPlan: 'No subscription yet',
    newsletterSubscribed: !!newsletterSubscribed,
    isAdmin,
    createdAt: new Date().toISOString()
  };

  db.users.push(user);

  if (user.newsletterSubscribed && !db.newsletterLeads.some((lead) => lead.email === user.email)) {
    db.newsletterLeads.push({
      email: user.email,
      subscribedAt: new Date().toISOString()
    });
  }

  writeDb(db);

  const token = signToken(user);
  return res.status(201).json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const db = readDb();
  const user = db.users.find((item) => item.email === normalizedEmail);

  if (!user || !verifyPassword(String(password), user.passwordHash)) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  user.isAdmin = superAdminEmails.includes(user.email);
  writeDb(db);

  const token = signToken(user);
  return res.status(200).json({ token, user: sanitizeUser(user) });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const db = readDb();
  const user = db.users.find((item) => item.id === req.user.id);

  if (!user) {
    return res.status(401).json({ message: 'Session is no longer valid.' });
  }

  user.isAdmin = superAdminEmails.includes(user.email);
  writeDb(db);

  return res.status(200).json({ user: sanitizeUser(user) });
});

app.patch('/api/users/me/subscription', requireAuth, requireSuperAdmin, (req, res) => {
  const { subscriptionPlan } = req.body || {};

  if (!subscriptionPlan || String(subscriptionPlan).trim().length < 3) {
    return res.status(400).json({ message: 'Please select a valid subscription package.' });
  }

  const db = readDb();
  const user = db.users.find((item) => item.id === req.user.id);

  if (!user) {
    return res.status(404).json({ message: 'User was not found.' });
  }

  user.subscriptionPlan = String(subscriptionPlan).trim();
  writeDb(db);

  return res.status(200).json({ user: sanitizeUser(user) });
});

app.patch('/api/admin/users/:userId/subscription', requireAuth, requireSuperAdmin, (req, res) => {
  const { subscriptionPlan } = req.body || {};
  const userId = String(req.params.userId || '').trim();

  if (!subscriptionPlan || String(subscriptionPlan).trim().length < 3) {
    return res.status(400).json({ message: 'Please select a valid subscription package.' });
  }

  if (!userId) {
    return res.status(400).json({ message: 'User ID is required.' });
  }

  const db = readDb();
  const user = db.users.find((item) => item.id === userId);

  if (!user) {
    return res.status(404).json({ message: 'User was not found.' });
  }

  user.subscriptionPlan = String(subscriptionPlan).trim();
  writeDb(db);

  return res.status(200).json({ user: sanitizeUser(user) });
});

app.patch('/api/users/me/newsletter', requireAuth, (req, res) => {
  const newsletterSubscribed = !!req.body?.newsletterSubscribed;
  const db = readDb();
  const user = db.users.find((item) => item.id === req.user.id);

  if (!user) {
    return res.status(404).json({ message: 'User was not found.' });
  }

  user.newsletterSubscribed = newsletterSubscribed;

  if (newsletterSubscribed && !db.newsletterLeads.some((lead) => lead.email === user.email)) {
    db.newsletterLeads.push({
      email: user.email,
      subscribedAt: new Date().toISOString()
    });
  }

  writeDb(db);

  return res.status(200).json({ user: sanitizeUser(user) });
});

app.post('/api/contact/submit', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const subject = String(req.body?.subject || '').trim();
  const message = String(req.body?.message || '').trim();
  const serviceFocus = Array.isArray(req.body?.serviceFocus) ? req.body.serviceFocus : [];
  const timeframe = String(req.body?.timeframe || '').trim();
  const cc = String(req.body?.cc || '').trim().toLowerCase();

  if (!name) {
    return res.status(400).json({ message: 'Name is required.' });
  }

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ message: 'Valid email is required.' });
  }

  if (!message) {
    return res.status(400).json({ message: 'Message is required.' });
  }

  const db = readDb();
  const submission = {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    name,
    email,
    subject,
    message,
    serviceFocus,
    timeframe,
    cc,
    submittedAt: new Date().toISOString()
  };

  db.contactSubmissions.push(submission);
  writeDb(db);

  return res.status(201).json({
    message: 'Contact submission received. We will get back to you soon!',
    submission: submission
  });
});


const LEAD_STATUSES = ['Nieuw', 'Gecontacteerd', 'Offerte verstuurd', 'Klant', 'Afgewezen'];

app.post('/api/leads', (req, res) => {
  const naam = String(req.body?.naam || '').trim().slice(0, 200);
  const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 254);
  const telefoon = String(req.body?.telefoon || '').trim().slice(0, 50);
  const bedrijfsnaam = String(req.body?.bedrijfsnaam || '').trim().slice(0, 200);
  const bericht = String(req.body?.bericht || '').trim().slice(0, 5000);

  if (!naam) {
    return res.status(400).json({ message: 'Naam is verplicht.' });
  }

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ message: 'Een geldig e-mailadres is verplicht.' });
  }

  if (!bericht) {
    return res.status(400).json({ message: 'Bericht is verplicht.' });
  }

  if (req.body?.gdprAkkoord !== true) {
    return res.status(400).json({ message: 'Akkoord met het privacybeleid is verplicht.' });
  }

  const db = readDb();
  const lead = {
    id: crypto.randomUUID(),
    naam,
    email,
    telefoon,
    bedrijfsnaam,
    bericht,
    status: 'Nieuw',
    notities: '',
    gdprAkkoord: true,
    aangemaaktOp: new Date().toISOString()
  };

  db.leads.push(lead);
  writeDb(db);

  return res.status(201).json({ message: 'Bedankt! We nemen snel contact met u op.', id: lead.id });
});

app.get('/api/leads', requireAuth, requireSuperAdmin, (_req, res) => {
  const db = readDb();
  const leads = [...db.leads].sort(
    (a, b) => new Date(b.aangemaaktOp).getTime() - new Date(a.aangemaaktOp).getTime()
  );
  return res.status(200).json({ leads });
});

app.patch('/api/leads/:id', requireAuth, requireSuperAdmin, (req, res) => {
  const db = readDb();
  const lead = db.leads.find((item) => item.id === req.params.id);

  if (!lead) {
    return res.status(404).json({ message: 'Lead niet gevonden.' });
  }

  if (req.body?.status !== undefined) {
    if (!LEAD_STATUSES.includes(req.body.status)) {
      return res.status(400).json({ message: 'Ongeldige status.' });
    }
    lead.status = req.body.status;
  }

  if (req.body?.notities !== undefined) {
    lead.notities = String(req.body.notities).slice(0, 5000);
  }

  writeDb(db);
  return res.status(200).json({ lead });
});

app.delete('/api/leads/:id', requireAuth, requireSuperAdmin, (req, res) => {
  const db = readDb();
  const index = db.leads.findIndex((item) => item.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ message: 'Lead niet gevonden.' });
  }

  db.leads.splice(index, 1);
  writeDb(db);
  return res.status(200).json({ message: 'Lead verwijderd.' });
});

app.post('/api/admin/contact-submissions/:submissionId/reply', requireAuth, requireSuperAdmin, async (req, res) => {
  const submissionId = String(req.params?.submissionId || '').trim();
  const templateName = String(req.body?.templateName || '').trim();
  const replyText = String(req.body?.replyText || '').trim();

  if (!submissionId) {
    return res.status(400).json({ message: 'Submission ID is required.' });
  }

  if (!replyText) {
    return res.status(400).json({ message: 'Reply text is required.' });
  }

  if (!mailTransporter) {
    return res.status(503).json({ message: 'Email delivery is not configured. Add SMTP_HOST, SMTP_USER, and SMTP_PASS to the backend environment.' });
  }

  const db = readDb();
  const submission = db.contactSubmissions.find((s) => s.id === submissionId);

  if (!submission) {
    return res.status(404).json({ message: 'Contact submission not found.' });
  }

  const emailSubject = submission.subject ? `Re: ${submission.subject}` : 'Reply from BrandLift';

  try {
    await mailTransporter.sendMail({
      from: smtpFrom,
      to: submission.email,
      cc: submission.cc || undefined,
      subject: emailSubject,
      text: `Hi ${submission.name},\n\n${replyText}\n\nBest regards,\nBrandLift\n${smtpFrom}`
    });
  } catch (error) {
    console.error('[contact.reply] email-error', error?.message || error);
    return res.status(502).json({ message: 'The reply could not be delivered. Check the BrandLift SMTP settings.' });
  }

  if (!submission.replies) {
    submission.replies = [];
  }

  const reply = {
    id: createId(),
    submissionId,
    templateName,
    from: smtpFrom,
    to: submission.email,
    cc: submission.cc || '',
    subject: emailSubject,
    replyText,
    sentAt: new Date().toISOString(),
    sentBy: req.user.email
  };

  submission.replies.push(reply);
  writeDb(db);

  return res.status(201).json({
    message: 'Reply sent successfully.',
    reply: reply
  });
});

app.post('/api/newsletter/subscribe', (req, res) => {
  const email = normalizeEmail(req.body?.email);

  if (!isValidEmail(email)) {
    return res.status(400).json({ message: 'Please enter a valid email address.' });
  }

  const db = readDb();

  if (!db.newsletterLeads.some((lead) => lead.email === email)) {
    db.newsletterLeads.push({
      email,
      subscribedAt: new Date().toISOString()
    });
    writeDb(db);
  }

  return res.status(200).json({ message: 'You have been added to the newsletter list.' });
});

app.get('/api/theme', (_req, res) => {
  return res.json({ theme: activeTheme(readDb().themeSettings) });
});

app.get('/api/admin/theme', requireAuth, requireSuperAdmin, (_req, res) => {
  const settings = readDb().themeSettings;
  return res.json({ settings, activeTheme: activeTheme(settings) });
});

app.patch('/api/admin/theme', requireAuth, requireSuperAdmin, (req, res) => {
  const { manualTheme } = req.body || {};
  if (!themeIds.includes(manualTheme)) {
    return res.status(400).json({ message: 'Select a valid theme.' });
  }
  const db = readDb();
  db.themeSettings.manualTheme = manualTheme;
  writeDb(db);
  return res.json({ settings: db.themeSettings, activeTheme: activeTheme(db.themeSettings) });
});

app.post('/api/admin/theme/schedules', requireAuth, requireSuperAdmin, (req, res) => {
  const { theme, startDate, endDate } = req.body || {};
  const db = readDb();
  const error = validateSchedule({ theme, startDate, endDate }, db.themeSettings.schedules);
  if (error) {
    return res.status(400).json({ message: error });
  }
  db.themeSettings.schedules.push({ id: crypto.randomBytes(16).toString('hex'), theme, startDate, endDate });
  db.themeSettings.schedules.sort((a, b) => a.startDate.localeCompare(b.startDate));
  writeDb(db);
  return res.status(201).json({ settings: db.themeSettings, activeTheme: activeTheme(db.themeSettings) });
});

app.delete('/api/admin/theme/schedules/:id', requireAuth, requireSuperAdmin, (req, res) => {
  const db = readDb();
  const index = db.themeSettings.schedules.findIndex((entry) => entry.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ message: 'Theme schedule not found.' });
  }
  db.themeSettings.schedules.splice(index, 1);
  writeDb(db);
  return res.json({ settings: db.themeSettings, activeTheme: activeTheme(db.themeSettings) });
});

app.get('/api/checkout/plans', (_req, res) => {
  return res.status(200).json({ plans: getCheckoutPlans() });
});

app.patch('/api/admin/pricing/:planId', requireAuth, requireSuperAdmin, (req, res) => {
  const planId = String(req.params.planId || '').trim().toLowerCase();
  const monthlyPriceEuro = Number(req.body?.monthlyPriceEuro);
  const rawTrialPrice = req.body?.trialPriceEuro;
  const trialPriceEuro = rawTrialPrice === null || rawTrialPrice === '' || rawTrialPrice === undefined
    ? null
    : Number(rawTrialPrice);

  if (!Number.isFinite(monthlyPriceEuro) || monthlyPriceEuro <= 0) {
    return res.status(400).json({ message: 'The monthly price must be greater than zero.' });
  }

  if (trialPriceEuro !== null && (!Number.isFinite(trialPriceEuro) || trialPriceEuro < 0)) {
    return res.status(400).json({ message: 'The sale price must be empty or a non-negative number.' });
  }

  const db = readDb();
  const plan = db.pricingPlans.find((entry) => entry.id === planId);
  if (!plan) {
    return res.status(404).json({ message: 'Pricing plan not found.' });
  }

  plan.monthlyPriceEuro = Number(monthlyPriceEuro.toFixed(2));
  plan.trialPriceEuro = trialPriceEuro === null ? null : Number(trialPriceEuro.toFixed(2));
  writeDb(db);
  checkoutPlans = db.pricingPlans;
  return res.status(200).json({ plan });
});

app.post('/api/checkout/sessions', requireAuth, (req, res) => {
  const planId = String(req.body?.planId || '').trim().toLowerCase();
  const customerName = String(req.user?.name || '').trim();
  const customerEmail = normalizeEmail(req.user?.email);
  const businessName = String(req.body?.businessName || '').trim();
  const newsletterSubscribed = !!req.body?.newsletterSubscribed;

  const selectedPlan = findCheckoutPlan(planId);
  if (!selectedPlan) {
    return res.status(400).json({ message: 'Please choose a valid plan.' });
  }

  if (customerName.length < 2) {
    return res.status(400).json({ message: 'Full name must be at least 2 characters.' });
  }

  if (!isValidEmail(customerEmail)) {
    return res.status(400).json({ message: 'Please provide a valid business email.' });
  }

  if (businessName.length < 2) {
    return res.status(400).json({ message: 'Business name must be at least 2 characters.' });
  }

  const db = readDb();
  const sessionId = createId();
  const session = {
    id: sessionId,
    userId: req.user.id,
    status: 'pending_payment',
    mode: 'simulation',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    plan: selectedPlan,
    customer: {
      name: customerName,
      email: customerEmail,
      businessName,
      newsletterSubscribed
    }
  };

  db.checkoutSessions.push(session);

  if (newsletterSubscribed && !db.newsletterLeads.some((lead) => lead.email === customerEmail)) {
    db.newsletterLeads.push({
      email: customerEmail,
      subscribedAt: new Date().toISOString()
    });
  }

  writeDb(db);

  const clientOrigin = toClientOrigin(req);

  return res.status(201).json({
    session,
    checkout: {
      provider: 'stripe',
      mode: 'simulation',
      paymentEnabled: false,
      nextUrl: `${clientOrigin}/checkout/success?session_id=${sessionId}`,
      cancelUrl: `${clientOrigin}/checkout/cancel?session_id=${sessionId}`
    }
  });
});

app.post('/api/checkout/sessions/:sessionId/simulate-webhook', requireAuth, (req, res) => {
  const sessionId = String(req.params.sessionId || '').trim();
  const eventType = String(req.body?.eventType || '').trim();

  if (!eventType) {
    return res.status(400).json({ message: 'eventType is required.' });
  }

  const db = readDb();
  const session = db.checkoutSessions.find((entry) => entry.id === sessionId);

  if (!session) {
    return res.status(404).json({ message: 'Checkout session not found.' });
  }

  if (!canAccessCheckoutSession(req, session)) {
    return res.status(403).json({ message: 'You cannot update this checkout session.' });
  }

  const updateResult = updateCheckoutSessionStatus(db, session, eventType, 'simulation');

  if (!updateResult.updated) {
    return res.status(400).json({ message: 'Unsupported webhook event type for simulation.' });
  }

  writeDb(db);

  return res.status(200).json({
    message: 'Webhook simulation processed.',
    session
  });
});

app.post('/api/webhooks/stripe', (req, res) => {
  const eventType = String(req.body?.type || '').trim();
  const stripeObject = req.body?.data?.object || {};
  const sessionIdFromMetadata = String(stripeObject?.metadata?.checkoutSessionId || '').trim();
  const sessionIdFromReference = String(stripeObject?.client_reference_id || '').trim();
  const localSessionId = sessionIdFromMetadata || sessionIdFromReference;

  if (!eventType) {
    return res.status(400).json({ message: 'Webhook event type is required.' });
  }

  if (!localSessionId) {
    return res.status(400).json({ message: 'No local checkout session id found in webhook payload.' });
  }

  const webhookSecret = String(process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  const suppliedSecret = String(req.headers['x-webhook-secret'] || '').trim();

  if (webhookSecret && suppliedSecret !== webhookSecret) {
    return res.status(401).json({ message: 'Invalid webhook secret.' });
  }

  const db = readDb();
  const session = db.checkoutSessions.find((entry) => entry.id === localSessionId);

  if (!session) {
    return res.status(404).json({ message: 'Checkout session not found for webhook.' });
  }

  const updateResult = updateCheckoutSessionStatus(db, session, eventType, 'stripe_webhook');

  if (!updateResult.updated) {
    return res.status(200).json({
      received: true,
      message: 'Event received but does not change checkout status.',
      session
    });
  }

  writeDb(db);

  return res.status(200).json({
    received: true,
    message: 'Webhook processed and checkout status updated.',
    session
  });
});

app.get('/api/checkout/sessions/:sessionId', requireAuth, (req, res) => {
  const sessionId = String(req.params.sessionId || '').trim();
  const db = readDb();
  const session = db.checkoutSessions.find((entry) => entry.id === sessionId);

  if (!session) {
    return res.status(404).json({ message: 'Checkout session not found.' });
  }

  if (!canAccessCheckoutSession(req, session)) {
    return res.status(403).json({ message: 'You cannot access this checkout session.' });
  }

  return res.status(200).json({ session });
});

app.get('/api/showcase', (_req, res) => {
  const db = readDb();
  const items = db.showcaseItems
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return res.status(200).json({ items });
});

app.post('/api/admin/showcase', requireAuth, requireSuperAdmin, (req, res) => {
  const name = String(req.body?.name || '').trim();
  const image = String(req.body?.image || '').trim();

  if (!name || name.length > 120) {
    return res.status(400).json({ message: 'A title between 1 and 120 characters is required.' });
  }

  if (!/^data:image\/(?:jpeg|jpg|png|gif|webp);base64,[a-z0-9+/=\r\n]+$/i.test(image)) {
    return res.status(400).json({ message: 'Please upload a valid JPG, PNG, GIF, or WebP image.' });
  }

  const item = {
    id: createId(),
    name,
    image,
    createdAt: new Date().toISOString(),
    addedBy: req.user.email
  };
  const db = readDb();
  db.showcaseItems.unshift(item);
  writeDb(db);
  return res.status(201).json({ item });
});

app.delete('/api/admin/showcase/:itemId', requireAuth, requireSuperAdmin, (req, res) => {
  const db = readDb();
  const itemIndex = db.showcaseItems.findIndex((item) => item.id === req.params.itemId);

  if (itemIndex === -1) {
    return res.status(404).json({ message: 'Showcase item not found.' });
  }

  db.showcaseItems.splice(itemIndex, 1);
  writeDb(db);
  return res.status(204).end();
});

app.get('/api/admin/clients', requireAuth, requireSuperAdmin, (req, res) => {
  const db = readDb();
  return res.status(200).json({ clients: db.users.map(sanitizeUser) });
});

app.get('/api/admin/newsletter-subscribers', requireAuth, requireSuperAdmin, (req, res) => {
  const db = readDb();
  return res.status(200).json({ subscribers: buildNewsletterSubscribers(db) });
});

app.get('/api/admin/contact-submissions', requireAuth, requireSuperAdmin, (req, res) => {
  const db = readDb();
  const submissions = db.contactSubmissions.sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );
  return res.status(200).json({ submissions });
});

app.post('/api/admin/newsletter-campaign', requireAuth, requireSuperAdmin, (req, res) => {
  const subject = String(req.body?.subject || '').trim();
  const body = String(req.body?.body || '').trim();
  const recipients = Array.isArray(req.body?.recipients)
    ? req.body.recipients.map((email) => normalizeEmail(email)).filter(Boolean)
    : [];

  if (!subject) {
    return res.status(400).json({ message: 'Subject is required.' });
  }

  if (!body) {
    return res.status(400).json({ message: 'Body is required.' });
  }

  if (!recipients.length) {
    return res.status(400).json({ message: 'Select at least one subscriber.' });
  }

  const db = readDb();
  const subscribers = buildNewsletterSubscribers(db).map((entry) => entry.email);
  const allowedRecipients = recipients.filter((email) => subscribers.includes(email));

  if (!allowedRecipients.length) {
    return res.status(400).json({ message: 'None of the selected recipients are subscribed.' });
  }

  db.campaigns.push({
    id: createId(),
    subject,
    body,
    recipients: allowedRecipients,
    sentBy: req.user.email,
    sentAt: new Date().toISOString(),
    mode: 'simulation'
  });

  writeDb(db);

  return res.status(200).json({
    message: 'Campaign dispatched successfully.',
    delivered: allowedRecipients.length,
    mode: 'simulation'
  });
});

app.post('/api/ai/chat', async (req, res) => {
  const startedAt = Date.now();
  const clientIp = getClientIp(req);
  const apiKey = String(process.env.OPENAI_API_KEY || '').trim();
  const normalizedMessages = normalizeChatMessages(req.body?.messages);
  const lastUserMessage = [...normalizedMessages].reverse().find((entry) => entry.role === 'user');

  if (!lastUserMessage) {
    return res.status(400).json({ message: 'At least one user message is required.' });
  }

  if (lastUserMessage.content.length < 2) {
    return res.status(400).json({ message: 'Please ask a slightly longer question.' });
  }

  if (isBlockedPrompt(lastUserMessage.content)) {
    return res.status(400).json({ message: 'This request cannot be processed.' });
  }

  if (!enforceAiRateLimit(clientIp)) {
    return res.status(429).json({ message: 'Rate limit reached. Please wait a minute and try again.' });
  }

  const cacheKey = buildCacheKey(normalizedMessages);
  const cached = getCachedAiReply(cacheKey);
  if (cached) {
    return res.status(200).json({
      reply: cached.text,
      meta: {
        cached: true,
        source: cached.source,
        model: cached.model
      }
    });
  }

  if (!apiKey) {
    const fallback = localFallbackReply(lastUserMessage.content);
    setCachedAiReply(cacheKey, { text: fallback, source: 'local-fallback', model: 'none' });
    return res.status(200).json({
      reply: fallback,
      meta: {
        cached: false,
        source: 'local-fallback',
        model: 'none'
      }
    });
  }

  let chosenModel = aiPrimaryModel;
  let fallbackUsed = false;

  try {
    let completion;

    try {
      completion = await callOpenAiChat({
        apiKey,
        model: aiPrimaryModel,
        messages: normalizedMessages
      });
    } catch (primaryError) {
      if (!aiFallbackModel || aiFallbackModel === aiPrimaryModel) {
        throw primaryError;
      }

      completion = await callOpenAiChat({
        apiKey,
        model: aiFallbackModel,
        messages: normalizedMessages
      });
      chosenModel = aiFallbackModel;
      fallbackUsed = true;
    }

    const latencyMs = Date.now() - startedAt;
    const estimatedPromptTokens = estimateTokensFromMessages(normalizedMessages);
    const promptTokens = completion.promptTokens || estimatedPromptTokens;

    console.log(
      `[ai.chat] ip=${clientIp} model=${chosenModel} fallback=${fallbackUsed} latencyMs=${latencyMs} promptTokens=${promptTokens} completionTokens=${completion.completionTokens}`
    );

    setCachedAiReply(cacheKey, { text: completion.text, source: 'openai', model: chosenModel });

    return res.status(200).json({
      reply: completion.text,
      meta: {
        cached: false,
        source: 'openai',
        model: chosenModel,
        fallbackUsed,
        latencyMs,
        promptTokens,
        completionTokens: completion.completionTokens
      }
    });
  } catch (error) {
    console.error('[ai.chat] provider-error', error?.message || error);
    return res.status(502).json({ message: 'AI service is currently unavailable. Please try again shortly.' });
  }
});

app.get('/api/health', (_req, res) => {
  return res.status(200).json({ ok: true });
});

app.use((_req, res) => {
  return res.status(404).json({ message: 'Route not found.' });
});

app.listen(port, () => {
  console.log(`Brandlift API running on http://localhost:${port}`);
  console.log(`Super-admin lock: ${superAdminEmails.join(', ')}`);
});
