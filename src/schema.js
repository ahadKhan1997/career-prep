// Single source of truth for the "SDE Prep 2027" Google Sheet layout.
// Columns are always mapped by header name, never by position.

export const STATUS = ['To do', 'In progress', 'Done', 'Skipped'];

const TOPIC_HEADERS = ['id', 'category', 'title', 'link', 'difficulty', 'status', 'date_done', 'confidence', 'revisit_date', 'companies', 'notes'];

export const TOPIC_TABS = ['DSA', 'System Design', 'OOP & LLD', 'Computer Networks', 'Cloud', 'Cyber Security', 'GenAI & Trends', 'SQL'];

export const TABS = [
  { name: 'Settings', slug: 'settings', headers: ['key', 'value'] },
  { name: 'Weekly Plan', slug: 'weekly-plan', headers: ['task_id', 'week_start', 'date', 'day', 'block', 'track', 'item_tab', 'item_id', 'title', 'est_min', 'status', 'bonus', 'notes'] },
  { name: 'DSA', slug: 'dsa', headers: TOPIC_HEADERS },
  { name: 'System Design', slug: 'system-design', headers: TOPIC_HEADERS },
  { name: 'OOP & LLD', slug: 'oop-lld', headers: TOPIC_HEADERS },
  { name: 'Computer Networks', slug: 'computer-networks', headers: TOPIC_HEADERS },
  { name: 'Cloud', slug: 'cloud', headers: TOPIC_HEADERS },
  { name: 'Cyber Security', slug: 'cyber-security', headers: TOPIC_HEADERS },
  { name: 'Cyber News', slug: 'cyber-news', headers: ['date', 'title', 'org', 'attack_type', 'lesson', 'source_url'] },
  { name: 'GenAI & Trends', slug: 'genai-trends', headers: TOPIC_HEADERS },
  { name: 'SQL', slug: 'sql', headers: TOPIC_HEADERS },
  { name: 'MSc', slug: 'msc', headers: ['module', 'assessment', 'type', 'due_date', 'weight', 'status'] },
  { name: 'Part-time', slug: 'part-time', headers: ['date', 'start', 'end', 'notes'] },
  { name: 'Networking (People)', slug: 'networking-people', headers: ['name', 'company', 'role', 'where_met', 'last_contact', 'next_step', 'next_date'] },
  { name: 'Companies', slug: 'companies', headers: ['company', 'interview_format', 'focus', 'status', 'notes'] },
  { name: 'Weekly Review', slug: 'weekly-review', headers: ['week_start', 'planned_min', 'done_min', 'by_track_json', 'notes'] },
];

export const TARGET_COMPANIES = ['Amazon', 'AWS', 'Google', 'Microsoft', 'Meta', 'Atlassian', 'Oracle', 'Qualcomm', 'D. E. Shaw', 'JPMorgan Chase', 'Stripe', 'Workday', 'LinkedIn', 'Intercom', 'TikTok'];
