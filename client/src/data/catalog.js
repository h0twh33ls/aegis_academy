// UI filter constants — must mirror the canonical lists in server/src/seedData.js
// (article categories) and the course schema (levels). These are configuration,
// not content: all catalogue records come from the API / admin dashboard.

export const levels = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export const courseLevels = ['Beginner', 'Intermediate', 'Advanced'];

export const articleCategories = ['All', 'Red Team Research', 'Methodology', 'Detection & Blue Team', 'Threat Intel', 'Purple Team'];

export const articleCategoryOptions = articleCategories.filter((c) => c !== 'All');

export const leadInterestOptions = [
  ['vapt', 'VAPT — penetration testing'],
  ['red-team', 'Red team operation'],
  ['ethical-hacking', 'Ethical hacking engagement'],
  ['cloud-security', 'Cloud security assessment'],
  ['soc-blue-team', 'SOC / blue team / incident response'],
  ['compliance-audit', 'Audit & compliance'],
  ['academy', 'Academy courses'],
  ['other', 'Something else'],
];

export const leadStatuses = ['new', 'contacted', 'qualified', 'closed'];
