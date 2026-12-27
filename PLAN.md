# Mac release update

The current release uses a Swift and WebKit application shell, a private bundled resource scheme and an atomic on-disk workspace with recovery copies. The browser storage adapter remains available for development. New workspaces start empty. The original implementation plan below records the earlier browser release and data model. See README.md for current behavior.

# Student Developer OS implementation plan

## Scope and milestones

1. Start with a standalone Vite app. Local browser storage is the source of truth. Core flows work without an account or remote service.
2. Define strict versioned schemas, a local calendar convention, seeded examples and a transactional data layer. Validate IDs and references before replacing a workspace. Keep example removal separate from full restore.
3. Build a responsive shell with hash navigation, collapsible sidebar, mobile drawer, searchable command palette, accessible dialogs, keyboard controls and theme tokens. Build the daily view around priorities and approaching deadlines. Keep the four summary metrics traceable to source records.
4. Implement tasks once and reuse their edit, completion, sorting and filtering controls across the list, board, calendar, project detail and daily view. Generate the next recurrence on completion. Support status changes with and without drag.
5. Build subject and project detail views with related records. Include chapter revision, assessments and linked resources. Add learning roadmaps, dated habit history, session logging and editable reflections and reviews.
6. Provide profile preferences, day and week boundaries, export, validated transactional restore and reversible example setup through settings.
7. Run strict type checks and browser tests with isolated profiles. Check persistence across browser restarts, task view consistency, parent-child flows, analytics, streak boundaries, reviews, keyboard shortcuts, destructive confirmations, import failures and mobile navigation. Inspect different viewport sizes.
8. Document install, operation, calculation rules, storage limits, tests and a maintenance guide.

## Data model

All collections have a string primary key and optional sample flag. Dates use local YYYY-MM-DD. Durations use integer minutes. Small lists of strings such as tags belong to a record. Child entities with independent lifecycles reference their parent by ID.

| Store              | Relations and fields                                                                                                                                                        |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| profiles           | Singleton name, program, theme, first weekday, task defaults                                                                                                                |
| tasks              | Optional project ID, title, description, category, priority, status, start and due dates, estimate, actual, tags, notes, recurrence, completion date and recurrence linkage |
| subjects           | Name, semester, instructor, description                                                                                                                                     |
| chapters           | Subject ID, title, notes, completed, revised, confidence                                                                                                                    |
| assignments, exams | Subject ID, title, date, completion, result, notes                                                                                                                          |
| goals              | Title, current and target levels, start and target dates                                                                                                                    |
| topics             | Goal ID, title, subtopics, learning status                                                                                                                                  |
| resources          | Goal or subject owner, title, URL                                                                                                                                           |
| projects           | Title, description, status, category, technologies, links, start, target, completion                                                                                        |
| milestones         | Project ID, title, date and completion                                                                                                                                      |
| habits, logs       | Habit title and start, one check per habit and day                                                                                                                          |
| sessions           | Study or coding, date, duration and title                                                                                                                                   |
| days, reviews      | Day or week start as ID, focus and reflection or review responses                                                                                                           |

## Integrity and interaction

A live query reads a consistent snapshot of the small personal database. Mutations validate a fresh snapshot inside a read/write transaction and write only changes. Deleting a parent removes dependent records after confirmation. Project tasks remain independent and are detached. Personal children of example parents need protection when clearing examples. File import checks format, schema version, uniqueness and references before committing. Daily summaries and charts are computed on read. Tests use disposable browser data.
