import api from '../services/api.js'
import { getCurrentDomain } from './domains.js'

/**
 * Prefix used to identify demo tasks in the system.
 * @type {string}
 */
const DEMO_PREFIX = '[DEMO] '

/**
 * Build a demo-tagged task payload.
 *
 * @param {object} task - Base task object.
 * @returns {object} Task payload with consistent defaults and demo marker.
 */
function withDemoDefaults(task) {
  const description = String(task.description || '').trim()
  const normalizedDescription = description.startsWith(DEMO_PREFIX)
    ? description
    : `${DEMO_PREFIX}${description}`

  return {
    user_id: 'default_user',
    priority: 'normal',
    status: 'pending',
    task_type: 'other',
    ...task,
    description: normalizedDescription,
  }
}

/**
 * Return demo tasks for a given domain.
 *
 * - `general`: returns 16 general productivity tasks.
 * - `research`: returns 22 research-focused tasks (papers, experiments, writing,
 *   deadlines, meetings) with a mix of completed and pending status.
 *
 * @param {string} domain - Domain name (`general` or `research`).
 * @returns {Array<object>} Array of task payloads ready for `/api/tasks`.
 */
export function getDemoTasks(domain) {
  const generalTasks = [
    {
      description: 'Call mom tomorrow at 3pm',
      action: 'call',
      people: ['mom'],
      datetime: '2026-02-22T15:00:00',
      priority: 'normal',
      status: 'pending',
      task_type: 'personal',
      category: 'personal',
    },
    {
      description: 'Schedule team meeting next Thursday at 2pm',
      action: 'schedule',
      people: ['team'],
      datetime: '2026-02-26T14:00:00',
      priority: 'high',
      status: 'pending',
      task_type: 'meeting',
      category: 'work',
    },
    {
      description: 'Buy groceries this weekend',
      action: 'buy',
      datetime: '2026-02-22T11:00:00',
      priority: 'normal',
      status: 'pending',
      task_type: 'shopping',
      category: 'shopping',
    },
    {
      description: 'Dentist appointment follow-up',
      action: 'visit',
      datetime: '2026-02-24T09:30:00',
      priority: 'high',
      status: 'pending',
      task_type: 'health',
      category: 'health',
    },
    {
      description: 'Finish monthly expense report',
      action: 'write',
      datetime: '2026-02-23T18:00:00',
      priority: 'high',
      status: 'pending',
      task_type: 'work',
      category: 'work',
    },
    {
      description: 'Plan weekend family lunch',
      action: 'plan',
      people: ['family'],
      datetime: '2026-02-21T19:00:00',
      priority: 'normal',
      status: 'completed',
      task_type: 'lunch',
      category: 'social',
    },
    {
      description: 'Send project status email to manager',
      action: 'email',
      people: ['manager'],
      datetime: '2026-02-21T10:00:00',
      priority: 'normal',
      status: 'completed',
      task_type: 'email',
      category: 'work',
    },
    {
      description: 'Morning yoga session',
      action: 'exercise',
      datetime: '2026-02-22T06:30:00',
      priority: 'low',
      status: 'pending',
      task_type: 'health',
      category: 'health',
    },
    {
      description: 'Pay electricity and internet bills',
      action: 'pay',
      datetime: '2026-02-25T20:00:00',
      priority: 'high',
      status: 'pending',
      task_type: 'personal',
      category: 'personal',
    },
    {
      description: 'Book annual health checkup',
      action: 'book',
      datetime: '2026-02-27T12:00:00',
      priority: 'normal',
      status: 'pending',
      task_type: 'health',
      category: 'health',
    },
    {
      description: 'Review sprint board and priorities',
      action: 'review',
      datetime: '2026-02-21T16:00:00',
      priority: 'normal',
      status: 'completed',
      task_type: 'work',
      category: 'work',
    },
    {
      description: 'Call bank about card limit',
      action: 'call',
      datetime: '2026-02-22T13:00:00',
      priority: 'normal',
      status: 'pending',
      task_type: 'call',
      category: 'personal',
    },
    {
      description: 'Pick up medicines from pharmacy',
      action: 'buy',
      datetime: '2026-02-22T18:30:00',
      priority: 'high',
      status: 'pending',
      task_type: 'shopping',
      category: 'health',
    },
    {
      description: 'Prepare slides for Monday sync',
      action: 'prepare',
      datetime: '2026-02-23T09:00:00',
      priority: 'high',
      status: 'pending',
      task_type: 'work',
      category: 'work',
    },
    {
      description: 'Dinner with college friends',
      action: 'attend',
      datetime: '2026-02-22T20:00:00',
      priority: 'low',
      status: 'pending',
      task_type: 'dinner',
      category: 'social',
    },
    {
      description: 'Declutter workspace for productivity',
      action: 'organize',
      datetime: '2026-02-21T21:00:00',
      priority: 'low',
      status: 'completed',
      task_type: 'personal',
      category: 'personal',
    },
  ]

  const researchTasks = [
    // Papers to read (5)
    {
      description: 'Read Attention Is All You Need paper by Vaswani 2017',
      action: 'read',
      category: 'papers',
      priority: 'high',
      status: 'pending',
      datetime: '2026-02-22T09:00:00',
      task_type: 'work',
    },
    {
      description: 'Read BERT: Pre-training of Deep Bidirectional Transformers',
      action: 'read',
      category: 'papers',
      priority: 'high',
      status: 'pending',
      datetime: '2026-02-22T11:00:00',
      task_type: 'work',
    },
    {
      description: 'Review LoRA adaptation paper and note key equations',
      action: 'review',
      category: 'papers',
      priority: 'normal',
      status: 'completed',
      datetime: '2026-02-20T14:00:00',
      task_type: 'work',
    },
    {
      description: 'Summarize Diffusion Models paper for group discussion',
      action: 'summarize',
      category: 'papers',
      priority: 'normal',
      status: 'pending',
      datetime: '2026-02-23T10:00:00',
      task_type: 'work',
    },
    {
      description: 'Read RLHF survey paper and capture open questions',
      action: 'read',
      category: 'papers',
      priority: 'normal',
      status: 'completed',
      datetime: '2026-02-19T17:00:00',
      task_type: 'work',
    },

    // Experiments logged (5)
    {
      description: 'Log experiment: BERT on SST-2 achieved 92.5% accuracy',
      action: 'experiment',
      category: 'experiments',
      notes: 'lr=2e-5, batch=32, epochs=3',
      priority: 'high',
      status: 'completed',
      datetime: '2026-02-20T12:30:00',
      task_type: 'work',
    },
    {
      description: 'Run ablation: remove attention heads on IMDB classifier',
      action: 'experiment',
      category: 'experiments',
      notes: 'heads=8→4, seed=42',
      priority: 'high',
      status: 'pending',
      datetime: '2026-02-22T15:30:00',
      task_type: 'work',
    },
    {
      description: 'Replicate baseline: RoBERTa on AG News',
      action: 'experiment',
      category: 'experiments',
      notes: 'tokenizer=bytebpe, max_len=128',
      priority: 'normal',
      status: 'completed',
      datetime: '2026-02-18T16:00:00',
      task_type: 'work',
    },
    {
      description: 'Grid search learning rates for NER model',
      action: 'experiment',
      category: 'experiments',
      notes: 'lr in [1e-5, 2e-5, 3e-5]',
      priority: 'normal',
      status: 'pending',
      datetime: '2026-02-23T13:00:00',
      task_type: 'work',
    },
    {
      description: 'Evaluate F1 on CoNLL after data augmentation',
      action: 'evaluate',
      category: 'experiments',
      notes: 'augmentation=backtranslation',
      priority: 'high',
      status: 'pending',
      datetime: '2026-02-24T11:30:00',
      task_type: 'work',
    },

    // Writing tasks (3)
    {
      description: 'Draft introduction section for workshop paper',
      action: 'write',
      category: 'writing',
      priority: 'high',
      status: 'pending',
      datetime: '2026-02-22T18:00:00',
      task_type: 'work',
    },
    {
      description: 'Revise methods section based on advisor feedback',
      action: 'revise',
      category: 'writing',
      priority: 'high',
      status: 'completed',
      datetime: '2026-02-20T19:00:00',
      task_type: 'work',
    },
    {
      description: 'Polish abstract and contribution bullets',
      action: 'edit',
      category: 'writing',
      priority: 'normal',
      status: 'pending',
      datetime: '2026-02-23T20:30:00',
      task_type: 'work',
    },

    // Deadlines (3)
    {
      description: 'NeurIPS 2026 submission deadline',
      datetime: '2026-05-15T23:59:00',
      category: 'deadlines',
      priority: 'high',
      status: 'pending',
      action: 'submit',
      task_type: 'work',
    },
    {
      description: 'ACL rebuttal deadline',
      datetime: '2026-03-08T17:00:00',
      category: 'deadlines',
      priority: 'high',
      status: 'pending',
      action: 'rebuttal',
      task_type: 'work',
    },
    {
      description: 'Camera-ready upload deadline for workshop',
      datetime: '2026-04-01T23:00:00',
      category: 'deadlines',
      priority: 'high',
      status: 'pending',
      action: 'upload',
      task_type: 'work',
    },

    // Meetings (2)
    {
      description: 'Weekly advisor meeting',
      action: 'meeting',
      category: 'meetings',
      people: ['advisor'],
      datetime: '2026-02-22T10:30:00',
      priority: 'normal',
      status: 'pending',
      task_type: 'meeting',
    },
    {
      description: 'Lab sync on experiment roadmap',
      action: 'meeting',
      category: 'meetings',
      people: ['lab-team'],
      datetime: '2026-02-24T17:00:00',
      priority: 'normal',
      status: 'completed',
      task_type: 'meeting',
    },

    // Additional mixed completed/pending tasks (4)
    {
      description: 'Prepare literature matrix spreadsheet',
      action: 'organize',
      category: 'papers',
      priority: 'normal',
      status: 'completed',
      datetime: '2026-02-18T09:00:00',
      task_type: 'work',
    },
    {
      description: 'Implement inference benchmark script',
      action: 'code',
      category: 'experiments',
      priority: 'normal',
      status: 'pending',
      datetime: '2026-02-25T12:00:00',
      task_type: 'work',
    },
    {
      description: 'Write related work comparison table',
      action: 'write',
      category: 'writing',
      priority: 'normal',
      status: 'completed',
      datetime: '2026-02-19T21:00:00',
      task_type: 'work',
    },
    {
      description: 'Finalize checklist for NeurIPS submission package',
      action: 'prepare',
      category: 'deadlines',
      priority: 'high',
      status: 'pending',
      datetime: '2026-05-10T11:00:00',
      task_type: 'work',
    },
  ]

  const selected = domain === 'research' ? researchTasks : generalTasks
  return selected.map(withDemoDefaults)
}

/**
 * Return domain-appropriate demo insights for visualization/testing.
 *
 * @param {string} domain - Domain name (`general` or `research`).
 * @returns {Array<object>} Pre-generated insight cards.
 */
export function getDemoInsights(domain) {
  if (domain === 'research') {
    return [
      {
        type: 'time_pattern',
        icon: '⏰',
        message: 'You schedule most research activities in the afternoon.',
        data: { preferred_hour: 15, period: 'afternoon', distribution: { 10: 3, 14: 5, 15: 6, 20: 2 } },
      },
      {
        type: 'category_pattern',
        icon: '🔬',
        message: "Your most common research activity: 'experiments' (7 times).",
        data: { top_action: 'experiments', top_actions: [{ action: 'experiments', count: 7 }, { action: 'papers', count: 6 }, { action: 'writing', count: 4 }] },
      },
      {
        type: 'completion_rate',
        icon: '📈',
        message: 'You complete 63.6% of your tasks (14/22).',
        data: { completed: 14, total: 22, completion_rate: 63.6 },
      },
      {
        type: 'reading_pattern',
        icon: '📚',
        message: "You've reviewed 6 papers recently. Great progress on literature review!",
        data: { papers_count: 6 },
      },
      {
        type: 'experiment_pattern',
        icon: '🧪',
        message: 'Your recent runs show improved accuracy when batch size is 32.',
        data: { best_batch_size: 32, observed_accuracy_delta: 1.4 },
      },
    ]
  }

  return [
    {
      type: 'time_pattern',
      icon: '⏰',
      message: 'You schedule most tasks in the evening.',
      data: { preferred_hour: 19, period: 'evening', distribution: { 9: 2, 14: 3, 19: 6, 21: 3 } },
    },
    {
      type: 'category_pattern',
      icon: '📊',
      message: "Your most common task type: 'work' (6 times).",
      data: { top_action: 'work', top_actions: [{ action: 'work', count: 6 }, { action: 'personal', count: 4 }, { action: 'health', count: 3 }] },
    },
    {
      type: 'completion_rate',
      icon: '🔥',
      message: 'You complete 81.2% of your tasks (13/16).',
      data: { completed: 13, total: 16, completion_rate: 81.2 },
    },
    {
      type: 'recurring_pattern',
      icon: '🔁',
      message: "You repeatedly schedule health and personal follow-ups. Nice consistency!",
      data: { count: 4, sample_description: 'Book annual health checkup' },
    },
    {
      type: 'balance_pattern',
      icon: '⚖️',
      message: 'Your task mix is balanced across work and personal priorities.',
      data: { work_share: 0.38, personal_share: 0.34, health_share: 0.18 },
    },
  ]
}

/**
 * Load demo tasks for the active or specified domain.
 *
 * Flow:
 * 1) Clear existing demo tasks.
 * 2) POST generated demo tasks to `/api/tasks`.
 *
 * @param {string} [domainName] - Optional domain override.
 * @returns {Promise<{success: boolean, imported: number, failed: number, errors: string[]}>}
 */
export async function loadDemoData(domainName) {
  const domain = domainName || getCurrentDomain()
  const tasks = getDemoTasks(domain)

  const clearResult = await clearDemoData()
  const errors = [...clearResult.errors]

  const results = await Promise.allSettled(tasks.map((task) => api.post('/tasks', task)))
  const imported = results.filter((result) => result.status === 'fulfilled').length
  const failed = results.length - imported

  results
    .filter((result) => result.status === 'rejected')
    .forEach((result) => {
      errors.push(result.reason?.message || 'Failed to create demo task')
    })

  return {
    success: failed === 0,
    imported,
    failed,
    errors,
  }
}

/**
 * Delete all demo tasks from current user's task list.
 *
 * Demo tasks are identified by description prefix `[DEMO] `.
 *
 * @returns {Promise<{success: boolean, deleted: number, failed: number, errors: string[]}>}
 */
export async function clearDemoData() {
  const errors = []

  try {
    const tasks = await api.get('/tasks')
    const demoTasks = (Array.isArray(tasks) ? tasks : []).filter((task) =>
      String(task?.description || '').startsWith(DEMO_PREFIX)
    )

    const deleteResults = await Promise.allSettled(
      demoTasks.map((task) => api.delete(`/tasks/${task.id}`))
    )

    const deleted = deleteResults.filter((result) => result.status === 'fulfilled').length
    const failed = deleteResults.length - deleted

    deleteResults
      .filter((result) => result.status === 'rejected')
      .forEach((result) => {
        errors.push(result.reason?.message || 'Failed to delete demo task')
      })

    return {
      success: failed === 0,
      deleted,
      failed,
      errors,
    }
  } catch (error) {
    return {
      success: false,
      deleted: 0,
      failed: 0,
      errors: [error?.message || 'Failed to clear demo data'],
    }
  }
}
