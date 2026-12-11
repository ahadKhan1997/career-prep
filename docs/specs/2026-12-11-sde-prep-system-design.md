# SDE Prep System — Design

**Date:** 11 Dec 2026
**Owner:** Ahad
**Location:** `C:\Users\Ahad\Documents\Projects\Career Prep`
**Status:** Approved 11 Dec 2026; AI assistant (5.8) added after approval

## 1. Intent and the why

Ahad wants to be **interview-ready for SDE roles at top companies in Ireland by Aug–Sep 2027**, so he can interview during the autumn hiring season and start after his MSc in Cyber Security at NCI finishes (Nov 2027).

A previous roadmap tried to cover everything in about 3 months. It was dropped after about a month because the pace couldn't hold. This system replaces it with:

- a **realistic 36-week plan** (14 Dec 2026 → ~22 Aug 2027) that adjusts itself week by week instead of breaking,
- **one place to see what to do today and how far he's come**, a dashboard backed by Google Sheets,
- **as little manual upkeep as possible**. Ahad has said manual effort is what wears him down (the same complaint came up in his job-search setup).

Background that shapes the content: 4 years as an SDE-2 at Verizon (React, Node, Python, PostgreSQL, CI/CD, GitLab, cloud, VPN). Intermediate Python. He has done some DSA and system design before, but **wants to start everything from scratch and do it properly**, so nothing is pre-marked as done. Laptop: ROG Strix, i5 13th gen, 16 GB RAM, RTX 4050 6 GB, Windows, with Ollama installed.

## 2. Goals, non-goals, anti-goals

**Goals**
1. **Plan and schedule:** a weekly plan built around his timetable that tells him what to do each day.
2. **Tracks covered:**
   - DSA and algorithms
   - System design (high-level)
   - OOP and low-level/object-oriented design
   - Computer networks (concepts)
   - Professional networking: people, referrals, meetups (my reading of "add networking separately")
   - Cloud
   - Cyber security: concepts, plus a digest of recent real-world attacks
   - GenAI and trending AI: whatever the market is asking for now
3. **Protect MSc time:** classes and deadlines are fixed blocks, and deadline or exam weeks get a lighter prep load automatically.
4. **Part-time work:** the plan reserves room for a ~20 h/week part-time job (not found yet). While there's no job, the spare time feeds an optional "bonus" queue.
5. **Progress tracking:** stored in Google Sheets, with a separate tab per topic.
6. **A beautiful dashboard and tracker,** built locally by Gemma 4 with Claude supervising.

**Non-goals**
- Job applications and job search. These stay in the existing `linkedin-job-agent` setup. The dashboard may show a link to it, nothing more.
- Teaching MSc module content. The system only schedules MSc time and tracks deadlines.
- DevOps as a separate track. Kubernetes/Helm-style work is out, and any cloud-side DevOps lives in the Cloud track.
- Building a GenAI capstone product.

**Anti-goals** (it would count as a failure even if it technically works)
- A week that can't realistically be finished. Overloading is exactly what killed the last plan.
- Upkeep that takes more than about 2 minutes a day (ticking items off) plus about 10 minutes a week (reviewing the replan).
- Anything that only works while the laptop is switched on.
- News items without a source link, or ones that are made up.

## 3. Constraints

- **Timetable:** Mon 14:00–18:00; Wed, Thu, Fri 09:00–13:00; Tuesday is free.
- **Part-time availability, once he has a job:** weekday evenings and full weekends.
- **Prep budget:** 12–15 hours/week for the core plan, assuming a ~20 h part-time job. This is my call; Ahad hasn't fixed his hours. It's stored in the Settings tab so changing it reshapes future weeks.
- **Gemma 4 runs locally through Ollama on a 6 GB GPU,** so only small variants will fit. Claude reviews and corrects everything Gemma writes.
- **Ahad wants local models used only for developing the dashboard.** Planning, replanning, news digests and content choices stay with Claude.
- **Google Sheets is the single source of truth** for progress and plans (Ahad's choice).

## 4. Approaches considered

| Approach | Trade-off |
|---|---|
| 1. Claude Project + a cloud tracker page using Claude's own storage + weekly scheduled task | Works from any device and the laptop can be off. Progress data lives only in Claude storage. |
| 2. Google Sheet + Project + weekly task | Reliable for Claude to read and write. Plain to look at. |
| 3. Local files + Claude Code on the laptop | Most flexible. Depends on the laptop being on, which is what broke his morning job-search automation. |

**Picked: a mix of 1 and 3, with Google Sheets as the data store** (Ahad's choice):

- The dashboard is **built locally** in the Career Prep folder by Gemma 4 with Claude supervising.
- It is **published as a Claude page** that reads and writes the Google Sheet through Ahad's Google Sheets connector. I've confirmed pages can call his connectors. So it runs from laptop or phone with the laptop off, and can optionally be installed as a desktop app.
- A **weekly scheduled task** runs in the cloud and also works through the Sheet.

## 5. The design (what Ahad decided, plus my calls)

### 5.1 Components

1. **Google Sheet "SDE Prep 2027"** holds all data. Tabs:

   | Tab | Holds |
   |---|---|
   | `Settings` | target date, weekly hours budget, part-time status (none / hours), phase dates |
   | `Weekly Plan` | one row per task: week, date, day, time block, track, item, est. minutes, status (To do / In progress / Done / Skipped), notes |
   | `DSA` | curated problem list: pattern, problem, link, difficulty, status, date solved, attempts, confidence 1–3, revisit date |
   | `System Design` | concepts + case studies, status, notes link |
   | `OOP & LLD` | SOLID, design patterns, LLD problems (parking lot, LRU cache, etc.), status |
   | `Computer Networks` | topics (OSI/TCP-IP, TCP vs UDP, DNS, HTTP/HTTPS/TLS, load balancing, CDNs, etc.), status |
   | `Networking (People)` | contacts: name, company, where met, last contact, next step; plus events/meetups attended |
   | `Companies` | target companies: interview format, focus areas, notes, prep status |
   | `Cloud` | AWS-first topics (IAM, VPC, EC2, S3, Lambda, RDS/DynamoDB, queues, monitoring), status |
   | `Cyber Security` | concepts (aligned with MSc modules where possible), status |
   | `Cyber News` | weekly digest rows: date, incident, who/what, attack type, lesson, source URL |
   | `GenAI & Trends` | topics (agents, RAG, MCP, evals, etc.) + monthly "what's trending in job ads" rows with source links |
   | `MSc` | modules, assessments, deadlines, weight, status |
   | `Part-time` | shifts (date, start, end), once a job exists |
   | `Weekly Review` | one row per week: planned vs done hours per track, notes from Claude's replan |

2. **Dashboard (Claude page)** shows:
   - **Today:** tasks with tick boxes
   - **This week:** calendar grid highlighting Tuesday and study blocks; MSc and part-time blocks shown as fixed
   - **Progress per track:** % done, plus DSA by pattern and difficulty
   - **Streak / consistency:** days with at least one task done
   - **Upcoming MSc deadlines**
   - **Latest cyber news and AI trends**
   - **Countdown to Aug 2027 and current phase**

   Every tick writes back to the Sheet immediately. The visual style is left to the build, but it should feel polished, not like a template.

3. **Claude Project "SDE Prep 2027"** holds:
   - **Instructions:** Ahad's background, the goal, the planning rules
   - **Knowledge files:** the syllabus per track and the timetable

   This is where Ahad chats day to day: "explain this problem", "I'm swamped this week", and so on.

4. **Weekly scheduled task** (Sunday ~19:40 Dublin time):
   - reads last week's progress from the Sheet,
   - writes next week's plan into `Weekly Plan`,
   - unfinished items roll forward or get dropped, never stacked endlessly,
   - lightens weeks with MSc deadlines,
   - adds 3–5 cyber attack items and, monthly, an AI-trends check, each with a source link,
   - writes a `Weekly Review` row.

5. **A Claude skill, "weekly-prep-replan,"** holds the planning rules, so the scheduled task and Project chats plan the same way. This is where the skill-creator request fits.

### 5.2 Phases (36 weeks)

| Phase | Dates | Focus |
|---|---|---|
| 1. Foundations | 14 Dec – 28 Feb | DSA patterns easy→medium; OOP + SOLID + core patterns; networking fundamentals; cloud fundamentals; system design basics |
| 2. Core | 1 Mar – 30 May | DSA medium (some hard); system design case studies; LLD problems; deeper cloud; GenAI |
| 3. Interview mode | 31 May – 22 Aug | mixed timed problem sets, mock interviews, revision of weak spots, company-specific prep, behavioural stories from Verizon work |

Every week, in every phase: a cyber concept plus the news digest, a GenAI/trends slot, and one review slot.

### 5.3 Default weekly mix (≈14.5 h)

| Track | Hours |
|---|---|
| DSA | 5 |
| System design + OOP/LLD | 3 |
| Computer networks / cloud | 2.5 |
| Professional networking | 1 |
| GenAI & trends | 1.5 |
| Cyber concept + news | 1 |
| Weekly review | 0.5 |

Tuesday carries the largest chunk (about 4–5 h). Phase 3 shifts hours toward mocks and mixed DSA.

### 5.4 Content size (my calls)

- **DSA:** about 170 problems, a NeetCode-150-style curated list plus extras. Everything starts as "To do"; Ahad is starting fresh.
- **System design:** about 20 concepts and 12 case studies (TinyURL included, redone from scratch).
- **OOP/LLD:** SOLID, about 10 patterns, about 10 LLD problems.
- **Computer networks:** about 15 topics. **Cloud:** about 15 AWS-first topics.
- **Cyber:** about 20 concepts. **GenAI:** about 12 topics.

Each item has one recommended free resource link.

### 5.4a Target companies

Amazon, AWS, Google, Microsoft, Meta, Atlassian, Oracle, Qualcomm, D. E. Shaw, JPMorgan Chase, Stripe, Workday, LinkedIn, Intercom and TikTok, plus other major and Fortune 500 employers hiring SDEs in Ireland (added to the `Companies` tab over time).

What this changes:
- The DSA list leans toward problems commonly reported for these companies.
- Phase 2–3 includes harder problems for the DSA-heavy interviewers (Google, D. E. Shaw).
- The OOP/LLD track gets extra weight for the companies that interview on design and Java/OOP (JPMorgan, Oracle, Atlassian).
- Phase 3 adds company-specific prep for each company where Ahad has a live application.

### 5.5 Rules for the weekly replan

- Never plan more than the hours budget. Skipped items go back to their track's queue; they don't pile up on next week.
- A week with an MSc deadline or exam gets 50% of the budget.
- When part-time status is "none", add an optional bonus list (about 4 h) that isn't counted in progress.
- DSA spaced repetition: low-confidence problems come back about 7 and 21 days later.
- Keep each phase's end dates; if a track falls behind, trim it rather than overload later weeks, and say so in the review row.

### 5.6 Build approach

- Claude Code runs in the Career Prep folder, with Gemma 4 (Ollama) writing the dashboard code and Claude reviewing, testing and fixing it.
- The dashboard is built against a mock data file first, then connected to the real Sheet.
- Claude, not Gemma, creates the Sheet and its starting content.

### 5.7 Calls made after the builder review (Ahad can correct any)

- **MSc dates and timetable:** once a semester, Ahad pastes or uploads his assessment schedule into a Project chat, and Claude fills in the `MSc` tab and the timetable in `Settings`. Semester breaks (Christmas, summer) are marked in `Settings` as "no classes", which frees those blocks for prep.
- **Part-time shifts:** the dashboard has a quick "add shift" form. If the `Part-time` tab is empty for the coming week while status is "employed", the Sunday task uses the default evening/weekend blocks and flags it in the review.
- **Who writes the code:** Gemma 4 is used to save Claude usage, not as a requirement. Gemma gets small, well-specified tasks (one component or module each). Claude reviews each one, and if Gemma fails a task twice, Claude writes it.
- **Mock interviews (Phase 3):** 1–2 per week. These are timed sessions with Claude in the Project (DSA, system design, behavioural), plus an optional peer-mock site. Each one is logged as a `Weekly Plan` task with a score and notes.
- **After 22 Aug 2027:** the weekly task switches to "maintenance mode" until Nov 2027, with about 5 h/week: DSA revisits of weak problems, plus company-specific prep for live interviews.

### 5.8 AI assistant in the dashboard (added 11 Dec 2026)

Ahad wants to ask questions and doubts from inside the dashboard. **Claude only for now** (Ahad's choice, to keep things simple).

- **Uses the page's built-in Claude access:** no keys, works from any device.
- **Pickers:** model and thinking level (low / medium / high). Each answer shows the model that actually answered.
- **Modes:** skill-style instruction files bundled with the page: Explain DSA problem, Mock interviewer, System design reviewer, Cyber news explainer, General doubt. Adding a mode means adding a file and republishing. These stand in for skills, because the page's Claude does not load his account skills or plugins.
- **Tools on his Sheet:** read today's tasks, read progress, mark a task done. These stand in for plugins.
- **Chat history** stays in that browser only.
- **Deferred:** Gemini/GPT/Gemma via a local "AI bridge" MCP server on the laptop. Claude pages can't contact other websites, so other providers would need that bridge. It can be added later without changing the rest.

## 6. Left to the builder

- Visual design of the dashboard (within "polished and distinctive").
- Exact problem list and resource links (within the sizes above).
- File layout in the Career Prep folder.
- Which Gemma 4 variant fits the GPU.
- Exact cron time.
- How the page handles connector errors and loading.
