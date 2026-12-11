---
tags: [skill-creator]
max_turns: 30
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, WebSearch, WebFetch]
---

its sunday evening (20 dec 2026), can you do my weekly replan for next week? i got through most of last week but skipped top k frequent elements.

This is a dry run: don't call the Google Sheets connector. snapshot.json is the Sheet as get_values returned it. Save the planned week as plan.json, the cyber news rows you would append as news.json (array of rows in the Cyber News header order), and your 5-line summary as summary.md.

Input files: snapshot.json
