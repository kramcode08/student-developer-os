import { test, expect, chromium, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { key, shift, streak, blank, saveRow, validate, weekOf } from '../src/model'
import { samples } from './examples'
import { clearSamples } from '../src/legacy'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const visit = async (page: Page, name: string) => {
  await button(page, name).first().click()
}
const dialog = (page: Page) => page.getByRole('dialog').last()
const field = (page: Page, name: string) => dialog(page).locator('[name="' + name + '"]')
async function submit(page: Page) {
  await dialog(page).locator('footer .primary').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}
async function add(page: Page, action: string, title: string) {
  await visit(page, action)
  await field(page, 'title').fill(title)
  await submit(page)
}
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
  await page.goto('/')
  await expect(page.locator('h1')).toContainText('Student')
})
test('task, full browser restart, board drag, completion, calendar edit and delete', async ({
  baseURL,
}, info) => {
  const path = info.outputPath('profile')
  const launch = () => chromium.launchPersistentContext(path, { channel: process.env.PW_CHANNEL })
  let context = await launch()
  let page = context.pages()[0]
  await page.goto(baseURL!)
  await visit(page, 'Quick add')
  await dialog(page).getByText('Add task').click()
  await field(page, 'title').fill('Restart test')
  await dialog(page).locator('summary').click()
  await field(page, 'tags').fill('persistence')
  await submit(page)
  await visit(page, 'My Tasks')
  await expect(page.getByText('Restart test')).toBeVisible()
  await context.close()
  context = await launch()
  page = context.pages()[0]
  await page.goto(baseURL + '/#tasks')
  await page.getByLabel('Search tasks').fill('persistence')
  await expect(page.getByText('Restart test')).toBeVisible()
  await visit(page, 'Kanban')
  await page.locator('.tile').dragTo(page.locator('.lane').nth(1))
  await expect(page.locator('.lane').nth(1)).toContainText('Restart test')
  await page.getByLabel('Move to status').selectOption('Done')
  await expect(page.locator('.lane').last()).toContainText('Restart test')
  await visit(page, 'Calendar')
  await expect(page.locator('.event.done')).toHaveText('Restart test')
  await page.locator('.event').click()
  await field(page, 'title').fill('Edited task')
  await submit(page)
  await visit(page, 'Completed')
  await page.getByText('Edited task').click()
  await dialog(page).getByLabel('Delete').click()
  await dialog(page).getByText('Delete', { exact: true }).click()
  await expect(page.getByText('Edited task')).toHaveCount(0)
  await context.close()
})
test('keyboard add, recurring task, search and filters', async ({ page }) => {
  await page.keyboard.press('n')
  await field(page, 'title').fill('Weekly practice')
  await field(page, 'repeat').selectOption('Weekly')
  await field(page, 'category').selectOption('Coding')
  await submit(page)
  await visit(page, 'My Tasks')
  await page.getByLabel('Category filter').selectOption('Coding')
  await page.getByRole('checkbox', { name: 'Weekly practice' }).click()
  await visit(page, 'Upcoming')
  await expect(page.getByText('Weekly practice')).toHaveCount(1)
  await visit(page, 'All tasks')
  await expect(page.getByText('Weekly practice')).toHaveCount(2)
  await page.keyboard.press('Control+k')
  await page.getByPlaceholder('Find a record', { exact: false }).fill('Weekly practice')
  await page.keyboard.press('Enter')
  await expect(field(page, 'title')).toHaveValue('Weekly practice')
})
test('subject, chapter, results, exam and assignment deadlines', async ({ page }) => {
  await visit(page, 'College')
  await add(page, 'Add subject', 'Data structures')
  await page.getByText('Data structures').click()
  await add(page, 'Chapter', 'Trees')
  await page.getByRole('checkbox', { name: 'Trees' }).click()
  await expect(page.locator('main')).toContainText('1 completed · 0 remaining')
  await visit(page, 'assignment')
  await field(page, 'title').fill('Binary tree lab')
  await field(page, 'marks').fill('18/20')
  await submit(page)
  await add(page, 'exam', 'Final viva')
  await page.reload()
  await expect(page.getByText('Trees')).toBeVisible()
  await expect(page.getByText(/18\/20/)).toBeVisible()
  await visit(page, 'Command Center')
  await expect(page.getByText('Final viva')).toBeVisible()
  await expect(page.getByText('Binary tree lab')).toBeVisible()
})
test('project, milestone, related task and project status', async ({ page }) => {
  await visit(page, 'Projects')
  await add(page, 'Add project', 'CLI tool')
  await page.getByText('CLI tool').click()
  await add(page, 'milestone', 'Alpha')
  await add(page, 'Task', 'Create parser')
  await page.getByRole('checkbox', { name: 'Alpha' }).click()
  await expect(page.getByText('1 / 2 complete')).toBeVisible()
  await visit(page, 'Back to Projects')
  await visit(page, 'Timeline')
  await expect(page.getByText('CLI tool')).toBeVisible()
  await visit(page, 'Kanban')
  await page
    .locator('.tile')
    .filter({ hasText: 'CLI tool' })
    .locator('select')
    .selectOption('Completed')
  await visit(page, 'Completed')
  await expect(page.getByText('CLI tool')).toBeVisible()
  await visit(page, 'Weekly Review')
  await expect(page.getByText(/Progress · .*CLI tool/)).toBeVisible()
})
test('goal roadmap and resource', async ({ page }) => {
  await visit(page, 'Learning Goals')
  await add(page, 'Add learning goal', 'Learn Rust')
  await page.getByText('Learn Rust').click()
  await add(page, 'Topic', 'Ownership')
  await page.getByLabel('Ownership status').selectOption('Completed')
  await visit(page, 'Resource')
  await field(page, 'title').fill('Rust book')
  await field(page, 'url').fill('https://doc.rust-lang.org/book/')
  await submit(page)
  await page.reload()
  await expect(page.getByLabel('Ownership status')).toHaveValue('Completed')
  await expect(page.getByRole('link', { name: 'Rust book' })).toHaveAttribute(
    'href',
    'https://doc.rust-lang.org/book/',
  )
})
test('habit history, session, reflection and saved weekly review', async ({ page }) => {
  await visit(page, 'Habits')
  await add(page, 'Add habit', 'Practice piano')
  const row = page.locator('.habitgrid').filter({ hasText: 'Practice piano' })
  await row.locator('.daycheck:enabled').last().click()
  await expect(row).toContainText('100%')
  await page.getByLabel('Habit history', { exact: true }).selectOption({ label: 'Practice piano' })
  await expect(page.locator('.heatmap [aria-pressed=true]')).toHaveCount(1)
  await visit(page, 'Command Center')
  await add(page, 'Log session', 'Study networks')
  await page.locator('.reflection').click()
  await field(page, 'well').fill('Built a model')
  await submit(page)
  await visit(page, 'Weekly Review')
  await page.getByLabel('What did I accomplish?').fill('First release')
  await visit(page, 'Save review')
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('What did I accomplish?')).toHaveValue('First release')
  await expect(page.getByText('Built a model')).toBeVisible()
  await visit(page, 'Previous')
  await expect(page.getByLabel('What did I accomplish?')).toHaveValue('')
  await page.getByText(/^Week of/).click()
  await expect(page.getByLabel('What did I accomplish?')).toHaveValue('First release')
  await visit(page, 'Activity log')
  await expect(page.getByText('Study networks')).toBeVisible()
})
test('preferences, export, invalid import and verified restore', async ({ page }) => {
  await add(page, 'Add task', 'Personal record')
  await visit(page, 'Settings')
  await page.getByLabel('Name', { exact: true }).fill('Taylor')
  await page.getByLabel('Week starts on').selectOption('0')
  await page.getByLabel('Theme').selectOption('Light')
  await visit(page, 'Save preferences')
  await expect(page.locator('.app')).toHaveClass(/light/)
  const wait = page.waitForEvent('download')
  await visit(page, 'Export JSON')
  const file = await (await wait).path()
  const raw = await readFile(file, 'utf8')
  const snapshot = JSON.parse(raw)
  expect(snapshot.data.profiles[0].name).toBe('Taylor')
  await visit(page, 'My Tasks')
  await page.getByText('Personal record').click()
  await field(page, 'title').fill('Renamed record')
  await submit(page)
  await visit(page, 'Settings')
  const input = page.locator('input[type=file]')
  snapshot.data.tasks[0].projectId = 'missing'
  await input.setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(snapshot)),
  })
  await expect(page.getByRole('alert')).toContainText('Invalid backup')
  await page.reload()
  await visit(page, 'My Tasks')
  await expect(page.locator('.taskline')).toHaveCount(1)
  await expect(page.getByText('Renamed record')).toBeVisible()
  await visit(page, 'Settings')
  await input.setInputFiles(file)
  await dialog(page).getByText('Restore', { exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('Backup restored')
  await page.reload()
  const exported = page.waitForEvent('download')
  await visit(page, 'Export JSON')
  expect(JSON.parse(await readFile(await (await exported).path(), 'utf8'))).toEqual(JSON.parse(raw))
})
test('mobile navigation and compact task entry', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 })
  for (const name of [
    'My Tasks',
    'Projects',
    'College',
    'Learning Goals',
    'Habits',
    'Weekly Review',
    'Settings',
    'Command Center',
  ]) {
    await visit(page, 'Open navigation')
    await visit(page, name)
    await expect(page.locator('.breadcrumb')).toHaveText(name)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  }
  await add(page, 'Add task', 'Mobile record')
  await visit(page, 'Open navigation')
  await visit(page, 'My Tasks')
  await expect(page.getByText('Mobile record')).toBeVisible()
})
test('local week boundaries, streaks, recurrence idempotence and sample cleanup', () => {
  const d = blank(),
    day = '2026-03-01'
  expect(weekOf(day, 1)).toBe('2026-02-23')
  expect(weekOf(day, 0)).toBe(day)
  d.logs = [-4, -2, -1].map((n) => ({ date: shift(day, n), habitId: 'a', id: String(n) }))
  expect(streak(d, 'a', day)).toBe(2)
  d.logs.push({ date: day, habitId: 'a', id: 'today' })
  expect(streak(d, 'a', day)).toBe(3)
  expect(streak(d, 'a', shift(day, 2))).toBe(0)
  const data = samples(key())
  const task = {
    ...data.tasks[0],
    repeat: 'Monthly' as const,
    status: 'Done' as const,
    start: '2028-01-31',
    date: '2028-01-31',
  }
  const count = data.tasks.length
  saveRow(data, 'tasks', task, day)
  expect(data.tasks.at(-1)?.date).toBe('2028-02-29')
  saveRow(data, 'tasks', { ...data.tasks[0], status: 'To do' }, day)
  saveRow(data, 'tasks', { ...data.tasks[0], status: 'Done' }, day)
  expect(data.tasks).toHaveLength(count + 1)
  data.chapters[0].sample = false
  clearSamples(data)
  expect(validate(data).subjects).toHaveLength(1)
})

test('clean workspace, focus, measured study time and empty analytics', async ({ page }) => {
  await visit(page, 'Settings')
  await expect(page.getByText('Reset samples')).toHaveCount(0)
  await visit(page, 'Command Center')
  await expect(page.locator('.metric strong')).toHaveText(['0', '0m', '0', '0%'])
  await visit(page, 'Set your focus for today')
  await field(page, 'focus').fill('Build a small classifier')
  await submit(page)
  await visit(page, 'Log session')
  await field(page, 'title').fill('Practice')
  await field(page, 'minutes').fill('75')
  await submit(page)
  await page.reload()
  await expect(page.locator('.focus')).toContainText('Build a small classifier')
  await expect(page.locator('.metric strong')).toHaveText(['0', '1h 15m', '0', '0%'])
  await page.locator('.metric').nth(1).click()
  await dialog(page).getByText('Practice').click()
  await field(page, 'kind').selectOption('Coding')
  await dialog(page).locator('footer .primary').click()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(page.locator('.metric strong')).toHaveText(['0', '0m', '1', '0%'])
})

test('date validation, cancel deletion and preserve linked tasks after project deletion', async ({
  page,
}) => {
  await visit(page, 'Projects')
  await add(page, 'Add project', 'Temporary project')
  await page.getByText('Temporary project').click()
  await visit(page, 'Task')
  await field(page, 'title').fill('Keep this task')
  const day = await field(page, 'start').inputValue()
  await field(page, 'date').fill(shift(day, -1))
  await dialog(page).locator('footer .primary').click()
  await expect(page.getByRole('alert')).toContainText('deadline')
  await field(page, 'date').fill(day)
  await submit(page)
  await visit(page, 'Edit project')
  await dialog(page).getByLabel('Delete').click()
  await dialog(page).getByText('Cancel').click()
  await expect(field(page, 'title')).toHaveValue('Temporary project')
  await dialog(page).getByLabel('Delete').click()
  await dialog(page).getByText('Delete', { exact: true }).click()
  await expect(page.locator('h1')).toHaveText('Projects')
  await visit(page, 'My Tasks')
  await page.getByText('Keep this task').click()
  await expect(field(page, 'projectId')).toHaveValue('')
})

test('tablet drawer closes on desktop resize, keyboard and calendar dates work', async ({
  page,
}) => {
  await page.setViewportSize({ width: 820, height: 900 })
  await visit(page, 'Open navigation')
  await page.setViewportSize({ width: 1280, height: 900 })
  await visit(page, 'Toggle sidebar')
  await visit(page, 'My Tasks')
  await visit(page, 'Calendar')
  await visit(page, 'Next')
  const day = page.locator('.calgrid>div:not(.off) .day').first()
  const label = await day.getAttribute('aria-label')
  await day.click()
  await expect(field(page, 'date')).toHaveValue(label!.slice(-10))
  await field(page, 'title').fill('Calendar task')
  await submit(page)
  await expect(page.locator('.event').filter({ hasText: 'Calendar task' })).toBeVisible()
  await visit(page, 'Upcoming')
  await expect(page.getByText('Calendar task')).toBeVisible()
})

test('midnight and a new week retain open tasks, past goals, habit logs and review history', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2027, 0, 3, 23, 59, 40) })
  await page.reload()
  await add(page, 'Add task', 'Unfinished across midnight')
  await visit(page, 'Set your focus for today')
  await field(page, 'focus').fill('Sunday focus')
  await submit(page)
  await visit(page, 'Habits')
  await add(page, 'Add habit', 'Daily practice')
  await page.getByRole('button', { name: 'Daily practice 2027-01-03' }).click()
  await expect(page.locator('.heatmap [aria-pressed=true]')).toHaveCount(1)
  await visit(page, 'Weekly Review')
  await page.getByLabel('What did I accomplish?').fill('Finished Sunday study')
  await visit(page, 'Save review')
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await visit(page, 'Command Center')
  await page.clock.fastForward(45000)
  await expect(page.locator('.heroDate')).toContainText('Monday, January 4, 2027')
  await expect(page.getByText('Unfinished across midnight')).toBeVisible()
  await page.reload()
  await visit(page, 'My Tasks')
  await visit(page, 'Overdue')
  await expect(page.getByText('Unfinished across midnight')).toBeVisible()
  await visit(page, 'Habits')
  await expect(page.locator('.heatmap [aria-pressed=true]')).toHaveCount(1)
  await visit(page, 'Weekly Review')
  await page.getByLabel('Reflection date').fill('2027-01-03')
  await expect(page.getByText(/Sunday focus/)).toBeVisible()
  await visit(page, 'Previous')
  await expect(page.getByLabel('What did I accomplish?')).toHaveValue('Finished Sunday study')
})
