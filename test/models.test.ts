import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeActivity,
  normalizeCalendar,
  normalizeDailyNote,
  normalizeDocument,
  normalizeIdea,
  normalizeProject,
  normalizeReport,
  normalizeTaskBoard,
} from '@/lib/models'

test('normalizes a document with YAML frontmatter and filename fallback', () => {
  const document = normalizeDocument(`---
tags: [work, "open claw"]
date: 2027-01-01
---

Body`, 'daily/new-note.md')

  assert.equal(document.kind, 'document')
  assert.deepEqual(document.slug, ['daily', 'new-note'])
  assert.equal(document.title, 'New Note')
  assert.equal(document.category, 'daily')
  assert.deepEqual(document.tags, ['work', 'open claw'])
  assert.equal(document.content.trim(), 'Body')
})

test('normalizes legacy project and idea fields without losing aliases', () => {
  const project = normalizeProject(`---
title: Launch
status: active
progress: 140
next: |
  Ship it
  Measure it
blockers: ["Needs review"]
repos: https://github.com/example/launch
---
A short description.`, 'projects/launch.md')
  const idea = normalizeIdea(`---
title: Better inbox
status: unknown
relatedProject: launch
date_suggested: 2027-01-01
---
The first proposal paragraph.

More detail.`, 'ideas/better-inbox.md')

  assert.equal(project.status, 'active')
  assert.equal(project.progress, 100)
  assert.deepEqual(project.remaining, ['Ship it', 'Measure it'])
  assert.deepEqual(project.repos, ['https://github.com/example/launch'])
  assert.deepEqual(project.blockers, ['Needs review'])
  assert.equal(idea.status, 'new')
  assert.equal(idea.project, 'launch')
  assert.equal(idea.proposal, 'The first proposal paragraph.')
  assert.equal(idea.date, '2027-01-01')
})

test('normalizes structured and checklist task-board Markdown', () => {
  const structured = normalizeTaskBoard(`---
tasks:
  - title: Review PR
    status: in progress
    due: 2027-01-03
    assignee: Ajay
---
`, 'projects/task-board.md')
  const legacy = normalizeTaskBoard(`## Open
- [ ] Write tests
- [x] Read brief
- [!] Waiting on review

| Task | Status | Priority |
| --- | --- | --- |
| Ship build | todo | high |`, 'projects/legacy-board.md')

  assert.equal(structured.tasks[0].status, 'in_progress')
  assert.equal(structured.tasks[0].dueDate, '2027-01-03')
  assert.equal(structured.tasks[0].owner, 'Ajay')
  assert.deepEqual(legacy.tasks.map((task) => task.status), ['todo', 'done', 'blocked', 'todo'])
  assert.equal(legacy.tasks[3].priority, 'high')
})

test('normalizes activity, reports, and daily notes into typed records', () => {
  const activity = normalizeActivity(`---
timestamp: 2027-01-01T12:30:00Z
type: coding
status: success
project: Mission Control
links: [https://example.test/run]
---
Completed the nightly build.`, 'mission-control/activity/run.md', 'activity')
  const report = normalizeReport('# Weekly report\n\nThe week went well.', 'reports/2027-01-01.md')
  const note = normalizeDailyNote('# Daily note\n\nRemember to review the draft.', 'daily/2027-01-01.md')

  assert.equal(activity.date, '2027-01-01')
  assert.equal(activity.status, 'success')
  assert.equal(activity.summary, 'Completed the nightly build.')
  assert.equal(activity.sourceSession, undefined)
  assert.deepEqual(activity.links, ['https://example.test/run'])
  assert.equal(report.kind, 'report')
  assert.equal(report.summary, 'The week went well.')
  assert.equal(note.kind, 'daily_note')
  assert.equal(note.date, '2027-01-01')
})

test('normalizes frontmatter and legacy list calendar records', () => {
  const calendar = normalizeCalendar(`---
title: Schedule
events:
  - title: Planning
    date: 2027-01-02
    type: recurring
    recurrence: weekly
  - title: Nightly build
    type: automation
    nextRun: 2027-01-03T04:00:00Z
---
`, 'projects/calendar.md')
  const legacy = normalizeCalendar(`## Calendar
- 2027-01-04 — Dentist
- Team sync`, 'projects/legacy-calendar.md')

  assert.equal(calendar.records[0].recordType, 'recurring')
  assert.equal(calendar.records[0].date, '2027-01-02')
  assert.equal(calendar.records[1].recordType, 'automation')
  assert.equal(calendar.records[1].nextRun, '2027-01-03T04:00:00.000Z')
  assert.deepEqual(legacy.records.map((record) => record.title), ['Dentist', 'Team sync'])
  assert.equal(legacy.records[0].date, '2027-01-04')
})
