# Student Developer OS

## Open the Mac app

Open **Applications → Student Developer OS** or search for it in Spotlight. The app runs entirely on your Mac. It requires no Terminal session, web server, internet access, account or API key. Closing the window quits the app. Save forms before closing. The Mac build uses Swift, AppKit, WebKit and the same React interface as the browser version.

This build targets Apple silicon on macOS 14 or later. It is signed locally for personal use on the development Mac. It has no Apple notarization for distribution. Replacing the app bundle preserves the separate data folder. Keep the app name and storage location unchanged when rebuilding.

## Data, backups and recovery

**Settings → Show data folder** opens the active folder under your user Library at `~/Library/Application Support/Student Developer OS/`. The Mac app saves each committed edit to a validated workspace, replacing the current file atomically. It only displays the change after the disk write succeeds. No timer or calendar event deletes your records.

| File | Contents |
| --- | --- |
| Workspace.json | The current workspace, including profile, settings and history |
| Previous.json | State immediately before the last saved change |
| Before-YYYY-MM-DD.json | State before the first edit on each active day, using the local date |
| Exports/ | Timestamped copies made by **Settings → Export JSON** |

Export opens Finder with the new file selected. Copy it to another disk or a backed-up location periodically. All copies are plain JSON, including notes and reflections. Keep them private. Dated snapshots accumulate locally and can be archived separately. There is no cloud sync.

For recovery, choose **Settings → Import JSON**, then pick a previous save, a dated copy or an export. You can also choose an external JSON file or drop it into the backup panel. Review the confirmation before restoring. Restore replaces the full workspace. Version 1 files are checked for field types, dates, duplicate IDs, duplicate habit checks and missing parents. Import skips records flagged as legacy examples and retains parents needed by personal records.

If the app detects an unreadable workspace, it stops loading instead of replacing it with empty data. Quit the app and copy the entire folder to a safe place. Keep the original file under a new name, then copy a known good recovery file into place as Workspace.json and reopen the app.

## Building from source

Development requires Node.js 24 and npm. For the Mac build, install the Xcode Command Line Tools on an Apple silicon Mac. Run these commands from the project folder.

```sh
npm ci
npm run mac
```

This produces **build/Student Developer OS.app**. Quit the installed copy before replacing it in Applications. Use `npm run mac -- --test` for a separate QA bundle and isolated workspace. To run native file and date tests independently, use the following commands.

```sh
mkdir -p build
swiftc mac/WorkspaceStore.swift mac/StoreTests.swift -o build/test-store
build/test-store
```

## Optional browser development server

Use Node.js 24 and npm. From this project directory, install dependencies once and start the local server.

```sh
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Leave that terminal open while you work. Stop with Ctrl+C. On subsequent runs use `npm run dev`. Port 5173 is fixed to keep your browser storage at a consistent address. If the port is occupied by this app, open the existing address.

For a production bundle run `npm run build`. Serve the resulting `dist/` folder with a static web server. To try the build on the same local address, stop the development server and run `npm run preview -- --port 5173 --strictPort`. The HTML needs an HTTP or HTTPS server. Use a trusted HTTPS origin for deployment. The app bundles its fonts, icons, and artwork. Only following links you add or example resources requires access to the linked sites.

## Start with your own data

1. In **Settings**, edit the name and program, select a theme, and choose your first weekday and default task category. New workspaces start with the editable name Student and Monday as the first weekday.
2. New workspaces begin empty. Your browser and Mac workspaces are separate. To move records between them, export the source and import into the destination after backing it up.
3. Click the focus text in the Command Center to set today's intention. Press **N** outside a form for a new task. Enter a title and save, or add scheduling, description, time, notes and tags. Click any task title to edit or delete it.
4. Use **Ctrl+K** or **⌘K** to search titles and actions. Arrow keys move focus, Enter activates, and Escape closes a dialog. Use the bell for the full list of unfinished deadlines. The sidebar can collapse. On phones, the top-left menu opens navigation.
5. **Log session** records study or coding work. Use **Activity log** to correct or remove an entry. Completing a task does not independently add a session.

## Working with each area

| Area | How to use it |
| --- | --- |
| My Tasks | Filter by priority and category. Search descriptions, tags, titles or notes. The board supports dragging and a status menu. Calendar items appear on their due date. Click a day number to create a task on that date. |
| College | Create a subject, then open its card to add chapters, assignments, exams and links. Click a chapter for notes, revision and confidence. Enter marks under the relevant assignment or exam. Check off submitted work and exams taken. |
| Learning Goals | Open a goal to create ordered topics, describe subtopics, change each stage and add links. |
| Projects | Open a card for milestones and linked tasks. The project selector in a task links existing work. Progress counts completed tasks and milestones equally. Project status is set separately. Delete a project to remove milestones and detach its tasks. |
| Habits | Create daily habits. Select days to toggle checks. Week arrows browse past weeks. Choose a habit to edit the 16-week heatmap. Click the habit name to edit it. |
| Weekly Review | Browse weeks, answer four questions, and save. Open a saved week from history. Use the date field under Daily reflections to view or update a day. Save form entries before navigating away. |
| Settings | Manage the profile, display, storage and backups. |

## Calculations and dates

- Local calendar days are stored as YYYY-MM-DD. Today includes started, unfinished tasks, including overdue work, and tasks completed today. Past deadlines stay attached. A fresh day's focus and habit checkboxes leave the prior day's history intact.
- The four summary values cover the configured calendar week through today. Sparklines and the grouped activity chart cover the latest seven days, including today. Tasks count by completion date. Study time sums study minutes. The chart counts individual sessions by kind.
- Completing a repeating task creates one successor from its scheduled dates. Monthly dates clamp to the last valid day of the next month. Reopening and completing the original again does not create another successor. Future entries are independent. Edit the newest pending entry to stop or change a recurrence.
- Habit rates divide checks by eligible days across the applicable habits, from each start date through today. Future days are excluded. The current streak counts back from today if checked, otherwise yesterday. An unfinished today leaves yesterday's streak intact.
- Weekly planned work counts tasks due in that week. Completed work counts completions in that week, including tasks originally scheduled elsewhere. A project progresses when the project itself, a linked task or a milestone is completed. Overdue work is evaluated through the review period. Review answers are saved by week start. Metrics are recalculated from existing records, so later edits and deletions can change historical totals.

## Browser storage limitations

The browser version uses Dexie and IndexedDB. Browser storage is specific to the browser profile, protocol, hostname and port. Using 127.0.0.1 instead of localhost opens separate storage. Clearing website data, ending private browsing or storage eviction can erase local records. Moving to another device or address requires export and import. The browser version has no automatic backups or cloud sync. Avoid editing the same record simultaneously in multiple tabs. Changes to a single record use the most recent save. The app is designed for one personal workspace and loads the full dataset into memory.

## Verify and extend without AI

```sh
npm run build
npx playwright install chromium --only-shell
npm test
```

The tests build and serve a production preview at localhost port 5189 using disposable browser profiles. With a local Chrome installation, `PW_CHANNEL=chrome npm test` is another option on macOS or Linux. For one scenario, run `npm test -- --grep "browser restart"`. For a failure, inspect the trace file path printed by Playwright with `npx playwright show-trace path/to/trace.zip`.

| File | Responsibility |
| --- | --- |
| [PLAN.md](PLAN.md) | Initial implementation plan and relationships |
| src/model.ts | Zod schemas, inferred types, integrity checks, local date helpers, recurrence, analytics |
| src/database.ts, src/browser.ts, src/mac.ts | Shared backup format and the two storage adapters |
| mac/main.swift and mac/WorkspaceStore.swift | Native window, packaged assets, application support storage and recovery |
| src/main.tsx and src/ui.tsx | Shell, hash routes, app context, dialogs, shared controls and boards |
| src/Editor.tsx | Form fields, defaults and row validation |
| src/Home.tsx and src/Landscape.tsx | Overview, charts and original scenery |
| src/Tasks.tsx, src/Workspaces.tsx, src/Tracking.tsx, src/Settings.tsx | Feature views |
| src/style.css | Color tokens, component rules and responsive breakpoints |
| tests/workflows.spec.ts | Browser journeys and date-rule tests |

For a first change, update a label in a view, inspect it with the local server, and run the build and tests. For a new data field, add a compatible default or migration in the schema, update the editor and test fixtures, and add a test that round-trips the field through JSON. Preserve old backups with explicit migrations if the file format changes. Before adding stores or indexes, freeze the existing Dexie version 1 store list and declare a new database version with its upgrade path. Keep mutations inside the transaction helper. Test migrations on a copy of a backup before using personal data.
