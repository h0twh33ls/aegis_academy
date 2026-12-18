// Canonical catalogue. Seeded into Postgres on start-up; also used by the
// in-memory fallback when DATABASE_URL is not configured (local demo only).
//
// All arrays are intentionally EMPTY — content is created by admins via the dashboard.
// Seed data has been removed; the platform starts empty and only contains real admin-created content.

export const services = [];
export const courses = [];
export const articleCategories = ['All', 'Red Team Research', 'Methodology', 'Detection & Blue Team', 'Threat Intel', 'Purple Team'];
export const articles = [];

// Export without 'All' for API validation
export const articleCategoriesForValidation = articleCategories.filter((c) => c !== 'All');

// ---- Detailed course outlines (merged into courses above at load) -----------------
export const courseDetails = {};

// ---- Detailed service briefs (merged into services above at load) ----------------
export const serviceDetails = {};

// ---- Site-wide settings (editable in Admin → Site Settings, stored in DB) -------
export const defaultSettings = {
  contactEmail: '',
  announcement: '',
  heroStats: [],
  testimonials: [],
  faqs: [],
};
