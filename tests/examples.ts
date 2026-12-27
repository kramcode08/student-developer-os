import { blank, shift, uid, profile, type Task } from '../src/model'

export function samples(today: string) {
  const d = blank(),
    day = (n: number) => shift(today, n)
  d.profiles = [profile]
  const ml = uid(),
    math = uid(),
    project = uid(),
    goal = uid()
  d.subjects = [
    {
      id: ml,
      title: 'Artificial Intelligence',
      semester: '1',
      instructor: 'Dr. Mehta',
      description: 'Foundations of AI and machine learning',
    },
    {
      id: math,
      title: 'Linear Algebra',
      semester: '1',
      instructor: 'Prof. Rao',
      description: 'Vectors, matrices and transformations',
    },
  ]
  d.chapters = ['Intelligent agents', 'Search algorithms', 'Neural networks'].map((title, i) => ({
    title,
    id: uid(),
    subjectId: ml,
    done: i < 1,
    confidence: i < 1 ? 'High' : 'Medium',
    revised: false,
    notes: '',
  }))
  d.assignments = [
    {
      id: uid(),
      title: 'AI lab report',
      subjectId: ml,
      date: day(1),
      marks: '',
      completed: '',
      notes: 'Include model evaluation results.',
    },
  ]
  d.exams = [
    {
      id: uid(),
      title: 'Linear algebra midterm',
      subjectId: math,
      date: day(3),
      marks: '',
      completed: '',
      notes: '',
    },
  ]
  d.projects = ['Portfolio website', 'StudyFlow', 'Neural net from scratch'].map((title, i) => ({
    id: i ? uid() : project,
    title,
    status: i === 2 ? 'Planned' : 'In progress',
    category: i === 2 ? 'AI' : 'Web app',
    tech: ['React, TypeScript', 'Python, Flask', 'Python, NumPy'][i],
    description: [
      'A home for my projects and writing.',
      'Plan focused study sessions.',
      'Build a small classifier using NumPy.',
    ][i],
    github: '',
    live: '',
    start: day(-14),
    date: day(14 + i * 6),
    completed: '',
  }))
  d.milestones = [
    { id: uid(), title: 'Portfolio v1 launch', projectId: project, date: day(5), completed: '' },
    { id: uid(), title: 'Wireframes', projectId: project, date: day(-4), completed: day(-3) },
  ]
  d.goals = [
    {
      id: goal,
      title: 'Python for beginners',
      current: 'Beginner',
      target: 'Independent projects',
      start: day(-16),
      date: day(30),
    },
  ]
  d.topics = [
    'Syntax and variables',
    'Control flow',
    'Functions',
    'Collections',
    'Files and exceptions',
    'Build a CLI',
  ].map((title, i) => ({
    id: uid(),
    title,
    goalId: goal,
    subtopics: [
      'Numbers, strings, booleans',
      'If statements, loops',
      'Arguments, return values',
      'Lists, sets, dictionaries',
      'Context managers, error handling',
      'Combine modules in a project',
    ][i],
    status: i < 2 ? 'Completed' : i === 2 ? 'Practicing' : i === 3 ? 'Learning' : 'Not Started',
  }))
  d.resources = [
    {
      id: uid(),
      ownerId: goal,
      owner: 'goals',
      title: 'The Python Tutorial',
      url: 'https://docs.python.org/3/tutorial/',
    },
  ]
  function task(
    title: string,
    category: Task['category'],
    priority: Task['priority'],
    estimate: number,
    n = 0,
    done = false,
  ): Task {
    return {
      id: uid(),
      title,
      category,
      priority,
      estimate,
      actual: done ? estimate : 0,
      description: '',
      tags: '',
      notes: '',
      start: day(n),
      date: day(n),
      completed: done ? day(n) : '',
      status: done ? 'Done' : 'To do',
      projectId: category === 'Projects' ? project : '',
      repeat: 'None',
      generated: false,
    }
  }
  d.tasks = [
    task('Finish neural networks assignment', 'College', 'High', 90),
    task('Solve 3 LeetCode problems', 'Coding', 'High', 60),
    task('Build portfolio landing page', 'Projects', 'Medium', 120),
    task('Review Python list comprehensions', 'Coding', 'Medium', 30),
    task('Read 10 pages of Deep Work', 'Personal', 'Low', 20, 0, true),
    task('Renew library membership', 'Personal', 'Low', 10, 6),
  ]
  d.tasks[1].status = 'In progress'
  const history = [
    'Practice matrix multiplication',
    'Organize lecture notes',
    'Implement binary search',
    'Sketch portfolio wireframes',
    'Write unit tests',
    'Review vector spaces',
    'Practice Python loops',
    'Set up project repository',
    'Prepare lab notebook',
    'Read about gradient descent',
    'Solve two array problems',
    'Revise search algorithms',
    'Update project README',
    'Study activation functions',
    'Prepare Python flashcards',
    'Plan study blocks',
    'Review class notes',
    'Read about recursion',
    'Practice NumPy indexing',
    'Clean up CSS',
    'Run through practice exam',
  ]
  let k = 0
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < [2, 4, 1, 3, 4, 3, 0][i]; j++)
      d.tasks.push(task(history[k++], j % 2 ? 'Coding' : 'College', 'Medium', 30, i - 6, true))
    for (let j = 0; j < [1, 2, 1, 3, 2, 1, 2][i]; j++)
      d.sessions.push({
        id: uid(),
        kind: 'Study',
        title: j ? 'AI revision' : 'Linear algebra',
        minutes: [45, 60, 90, 45, 60, 75, 60][i],
        date: day(i - 6),
      })
    for (let j = 0; j < [1, 0, 1, 2, 1, 2, 1][i]; j++)
      d.sessions.push({
        id: uid(),
        kind: 'Coding',
        title: 'Python practice',
        minutes: 30,
        date: day(i - 6),
      })
  }
  d.habits = ['Coding practice', 'Read 10 pages', 'Exercise', 'Daily planning'].map((title, i) => {
    const id = uid()
    for (let j = -15; j <= 0; j++)
      if ((j - i * 2) % 7 !== -3 && !(j === 0 && i === 2))
        d.logs.push({ id: uid(), habitId: id, date: day(j) })
    return { id, title, start: day(-15) }
  })
  d.days = [
    {
      id: today,
      focus: 'Finish the AI assignment and make time for coding practice.',
      well: '',
      struggle: '',
      improve: '',
    },
  ]
  for (const [t, rows] of Object.entries(d))
    if (t !== 'profiles') for (const r of rows) r.sample = true
  return d
}
