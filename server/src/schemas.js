import { z } from 'zod';
import { articleCategoriesForValidation } from './seedData.js';

// ---- shared ---------------------------------------------------------------

const EMAIL_SCHEMA = z.string().trim().email().max(120).toLowerCase();
const SLUG_SCHEMA = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80);
const COHORT_SCHEMA = z.string().max(60);
const IMAGE_SCHEMA = z.string().max(300).refine((value) => {
  if (!value) return true;
  if (value.startsWith('/images/') && !value.includes('..')) return true;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}, '"image" must be a site-relative /images/ path or an https:// URL.');

export const courseQuerySchema = z.object({
  track: z.string().trim().max(40).optional(),
  level: z.string().trim().max(40).optional(),
  search: z.string().trim().max(80).optional(),
}).strict();

export const articleQuerySchema = z.object({
  category: z.string().trim().max(60).optional(),
  search: z.string().trim().max(80).optional(),
}).strict();
export const emptyQuerySchema = z.object({}).strict();

export const slugParamsSchema = z.object({ slug: SLUG_SCHEMA }).strict();
export const idParamsSchema = z.object({
  id: z.string().regex(/^[1-9]\d{0,9}$/).refine((value) => Number(value) <= 2147483647),
}).strict();
export const enrollmentRefParamsSchema = z.object({
  ref: z.string().regex(/^[A-Za-z0-9-]{1,80}$/),
}).strict();

// ---- auth ----------------------------------------------------------------

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: EMAIL_SCHEMA,
  password: z.string().min(8).max(128),
}).strict();

export const loginSchema = z.object({
  email: EMAIL_SCHEMA,
  password: z.string().max(128),
}).strict();

export const changePasswordSchema = z.object({
  current: z.string().max(128),
  next: z.string().min(8).max(128),
  confirm: z.string().min(8).max(128),
}).strict().refine((data) => data.next === data.confirm, {
  message: 'New passwords do not match.',
  path: ['confirm'],
});

// ---- public writes ---------------------------------------------------------

export const enrollmentSchema = z.object({
  courseSlug: SLUG_SCHEMA,
  name: z.string().min(1).max(80),
  email: EMAIL_SCHEMA,
  phone: z.string().max(30).optional(),
  cohort: COHORT_SCHEMA.optional(),
}).strict();

export const leadSchema = z.object({
  name: z.string().min(1).max(80),
  email: EMAIL_SCHEMA,
  company: z.string().max(120).optional(),
  interest: z.enum(['vapt', 'red-team', 'ethical-hacking', 'cloud-security', 'soc-blue-team', 'compliance-audit', 'academy', 'other']),
  message: z.string().max(1000).optional(),
}).strict();

// ---- admin: courses -------------------------------------------------------

const moduleSchema = z.object({
  title: z.string().min(1).max(160),
  duration: z.string().max(60).optional(),
  topics: z.array(z.string().max(300)).max(20).optional(),
  lab: z.string().max(400).optional(),
}).strict();

export const courseCreateSchema = z.object({
  slug: SLUG_SCHEMA,
  title: z.string().min(1).max(160),
  track: z.string().min(1).max(80),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  durationWeeks: z.number().int().min(1).max(52),
  lessons: z.number().int().min(1).max(500),
  format: z.string().min(1).max(120),
  priceInr: z.number().int().min(0).max(9999999),
  rating: z.number().min(0).max(5).optional(),
  students: z.number().int().min(0).max(999999).optional(),
  description: z.string().min(1).max(2000),
  outcomes: z.array(z.string().max(300)).max(12).optional(),
  syllabus: z.array(z.string().max(300)).max(16).optional(),
  image: IMAGE_SCHEMA.optional(),
  modules: z.array(moduleSchema).max(12).optional(),
  prerequisites: z.array(z.string().max(300)).max(12).optional(),
  whoFor: z.array(z.string().max(300)).max(12).optional(),
  tools: z.array(z.string().max(300)).max(20).optional(),
  projects: z.array(z.string().max(300)).max(12).optional(),
  careerRoles: z.array(z.string().max(300)).max(12).optional(),
}).strict();

export const courseUpdateSchema = courseCreateSchema.partial().strict();

// ---- admin: services -------------------------------------------------------

export const serviceCreateSchema = z.object({
  slug: SLUG_SCHEMA,
  icon: z.string().min(1).max(4),
  title: z.string().min(1).max(80),
  subtitle: z.string().min(1).max(120),
  description: z.string().min(1).max(2000),
  points: z.array(z.string().max(300)).max(10).optional(),
  tag: z.string().max(40).optional(),
  details: z.array(z.string().max(4000)).max(6).optional(),
  deliverables: z.array(z.string().max(300)).max(10).optional(),
  timeline: z.string().max(120).optional(),
  format: z.string().max(120).optional(),
  standards: z.array(z.string().max(300)).max(8).optional(),
  whoFor: z.string().max(200).optional(),
  sampleOutcome: z.string().max(500).optional(),
}).strict();

export const serviceUpdateSchema = serviceCreateSchema.partial().strict();

// ---- admin: articles -------------------------------------------------------

export const articleCreateSchema = z.object({
  slug: SLUG_SCHEMA,
  title: z.string().min(1).max(160),
  category: z.enum(articleCategoriesForValidation),
  excerpt: z.string().min(1).max(300),
  author: z.string().min(1).max(120),
  date: z.string().max(20),
  readMinutes: z.number().int().min(1).max(200),
  tags: z.array(z.string().max(300)).max(12).optional(),
  featured: z.boolean().optional(),
  content: z.array(z.string().max(4000)).max(12).optional(),
}).strict();

export const articleUpdateSchema = articleCreateSchema.partial().strict();

// ---- admin: enrolments ---------------------------------------------------

export const enrollmentUpdateSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  email: EMAIL_SCHEMA.optional(),
  phone: z.string().max(30).optional(),
  cohort: COHORT_SCHEMA.optional(),
}).strict();

// ---- admin: leads ----------------------------------------------------------

export const leadUpdateSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  email: EMAIL_SCHEMA.optional(),
  company: z.string().max(120).optional(),
  interest: z.enum(['vapt', 'red-team', 'ethical-hacking', 'cloud-security', 'soc-blue-team', 'compliance-audit', 'academy', 'other']).optional(),
  message: z.string().max(1000).optional(),
  status: z.enum(['new', 'contacted', 'qualified', 'closed']).optional(),
}).strict();

// ---- admin: users ----------------------------------------------------------

export const userCreateSchema = z.object({
  name: z.string().min(1).max(80),
  email: EMAIL_SCHEMA,
  password: z.string().min(8).max(128),
  role: z.enum(['user', 'admin']).optional(),
}).strict();

export const userRoleSchema = z.object({
  role: z.enum(['user', 'admin']),
}).strict();

// ---- admin: settings -------------------------------------------------------

const statSchema = z.object({
  value: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() ? Number(value) : value),
    z.number().int().min(0).max(999999),
  ),
  suffix: z.string().max(6).optional(),
  label: z.string().max(80).optional(),
}).strict();

const testimonialSchema = z.object({
  quote: z.string().min(1).max(500),
  author: z.string().min(1).max(120),
}).strict();

const faqSchema = z.object({
  question: z.string().min(1).max(240),
  answer: z.string().min(1).max(1200),
}).strict();

export const settingsSchema = z.object({
  contactEmail: EMAIL_SCHEMA.optional(),
  announcement: z.string().max(300).optional(),
  heroStats: z.array(statSchema).length(0).or(z.array(statSchema).length(4)).optional(),
  testimonials: z.array(testimonialSchema).max(12).optional(),
  faqs: z.array(faqSchema).max(12).optional(),
}).strict();
