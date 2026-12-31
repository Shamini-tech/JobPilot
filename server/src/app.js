import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { OAuth2Client } from 'google-auth-library';
import { User, Job } from './models.js';
import { score } from './ai.js';

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const fail = (res, status, error) => res.status(status).json({ error });
const text = (v) => (typeof v === 'string' ? v.trim() : '');
const publicUser = (u) => ({ name: u.name, email: u.email, resume: u.resume });
const session = (u) => ({ token: jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: '7d' }), user: publicUser(u) });
const FIELDS = ['company', 'role', 'link', 'description', 'notes', 'status'];
const pick = (body) => Object.fromEntries(FIELDS.filter((f) => typeof body?.[f] === 'string').map((f) => [f, body[f]]));

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/config', (req, res) => res.json({ googleClientId: process.env.GOOGLE_CLIENT_ID || null }));

  app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, message: { error: 'Too many attempts. Try again later.' } }));

  app.post('/api/auth/register', wrap(async (req, res) => {
    const name = text(req.body?.name), email = text(req.body?.email).toLowerCase(), password = req.body?.password;
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) return fail(res, 400, 'Enter your name and a valid email.');
    if (typeof password !== 'string' || password.length < 8) return fail(res, 400, 'Password must be at least 8 characters.');
    if (await User.exists({ email })) return fail(res, 409, 'An account with this email already exists.');
    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10) });
    res.status(201).json(session(user));
  }));

  app.post('/api/auth/login', wrap(async (req, res) => {
    const user = await User.findOne({ email: text(req.body?.email).toLowerCase() });
    const ok = user?.passwordHash && typeof req.body?.password === 'string' && await bcrypt.compare(req.body.password, user.passwordHash);
    if (!ok) return fail(res, 401, 'Wrong email or password.');
    res.json(session(user));
  }));

  app.post('/api/auth/google', wrap(async (req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) return fail(res, 400, 'Google sign-in is not set up.');
    let p;
    try {
      const ticket = await new OAuth2Client(clientId).verifyIdToken({ idToken: req.body?.credential, audience: clientId });
      p = ticket.getPayload();
    } catch {
      return fail(res, 401, 'Google sign-in failed.');
    }
    if (!p.email_verified) return fail(res, 401, 'Google email is not verified.');
    let user = await User.findOne({ email: p.email.toLowerCase() });
    if (!user) user = await User.create({ name: p.name || p.email, email: p.email, googleId: p.sub });
    else if (!user.googleId) {
      // Google has proved who owns this email, so drop any password set by someone who had not.
      user.googleId = p.sub;
      user.passwordHash = undefined;
      await user.save();
    }
    res.json(session(user));
  }));

  // Everything below needs a signed-in user.
  app.use('/api', wrap(async (req, res, next) => {
    try {
      const { id } = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), process.env.JWT_SECRET);
      req.user = await User.findById(id);
    } catch { req.user = null; }
    if (!req.user) return fail(res, 401, 'Please sign in again.');
    next();
  }));

  app.get('/api/me', (req, res) => res.json(publicUser(req.user)));

  app.put('/api/me/resume', wrap(async (req, res) => {
    req.user.resume = text(req.body?.resume);
    await req.user.save();
    // Re-score saved jobs against the new resume.
    const jobs = await Job.find({ user: req.user.id, description: { $ne: '' } });
    for (const job of jobs) {
      job.match = req.user.resume ? await score(req.user.resume, job.description) : undefined;
      await job.save();
    }
    res.json(publicUser(req.user));
  }));

  app.get('/api/jobs', wrap(async (req, res) => res.json(await Job.find({ user: req.user.id }).sort({ createdAt: -1 }))));

  const rescore = async (job, user) => {
    job.match = user.resume && job.description ? await score(user.resume, job.description) : undefined;
  };

  app.post('/api/jobs', wrap(async (req, res) => {
    const job = new Job({ ...pick(req.body), user: req.user.id });
    await job.validate();
    await rescore(job, req.user);
    await job.save();
    res.status(201).json(job);
  }));

  const own = wrap(async (req, res, next) => {
    req.job = mongoose.isValidObjectId(req.params.id) && await Job.findOne({ _id: req.params.id, user: req.user.id });
    if (!req.job) return fail(res, 404, 'Job not found.');
    next();
  });

  app.patch('/api/jobs/:id', own, wrap(async (req, res) => {
    req.job.set(pick(req.body));
    const changed = req.job.isModified('description');
    await req.job.validate();
    if (changed) await rescore(req.job, req.user);
    await req.job.save();
    res.json(req.job);
  }));

  app.delete('/api/jobs/:id', own, wrap(async (req, res) => {
    await req.job.deleteOne();
    res.status(204).end();
  }));

  app.use('/api', (req, res) => fail(res, 404, 'Not found.'));

  // In production the same server also serves the built React app.
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
  if (fs.existsSync(dist)) app.use(express.static(dist));

  app.use((err, req, res, next) => {
    if (err.name === 'ValidationError') return fail(res, 400, 'Please check the fields. Company and role are required.');
    if (err.type === 'entity.parse.failed') return fail(res, 400, 'Invalid request.');
    console.error(err);
    fail(res, 500, 'Something went wrong.');
  });
  return app;
}
