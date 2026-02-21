import { useEffect, useState } from 'react'

import ChatInterface from './components/chat/ChatInterface.jsx'
import DomainSwitcher from './components/common/DomainSwitcher.jsx'
import DemoControls from './components/demo/DemoControls.jsx'
import InsightsPanel from './components/insights/InsightsPanel.jsx'
import TaskList from './components/tasks/TaskList.jsx'
import TaskForm from './components/tasks/TaskForm.jsx'
import { domains, getCurrentDomain, setDomain } from './config/domains.js'
import { getInsights } from './services/insightsService.js'
import { getTasks } from './services/taskService.js'

/**
 * Main SmartTask AI application shell.
 *
 * @returns {JSX.Element} App component.
 */
export default function App() {
  const [insights, setInsights] = useState([])
  const [tasks, setTasks] = useState([])
  const [currentDomain, setCurrentDomain] = useState(getCurrentDomain())
  const [activeTab, setActiveTab] = useState('chat')
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [theme, setTheme] = useState('light')
  const [logoLoadError, setLogoLoadError] = useState(false)
  const config = domains[currentDomain]
  const headerLogo = '/dark-energy-logo.png'

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  /**
   * Load insights from backend and update state.
   *
   * @returns {Promise<void>}
   */
  const refreshInsights = async () => {
    try {
      const data = await getInsights()
      setInsights(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err?.message || 'Failed to load insights')
    }
  }

  /**
   * Load tasks from backend and update state.
   *
   * @returns {Promise<void>}
   */
  const refreshTasks = async () => {
    try {
      const data = await getTasks()
      setTasks(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err?.message || 'Failed to load tasks')
    }
  }

  useEffect(() => {
    // Check URL parameters on mount
    const urlParams = new URLSearchParams(window.location.search)

    // Check for domain parameter: ?domain=research
    const domainParam = urlParams.get('domain')
    const resolvedDomain =
      domainParam === 'research' || domainParam === 'general'
        ? domainParam
        : getCurrentDomain()

    if (domainParam === 'research' || domainParam === 'general') {
      setCurrentDomain(domainParam)
      setDomain(domainParam)
    }

    // Check for demo parameter: ?demo=true
    const demoParam = urlParams.get('demo')
    if (demoParam === 'true') {
      import('./config/demoData.js').then(({ loadDemoData }) => {
        loadDemoData(resolvedDomain).then(() => {
          console.log('Demo data loaded')
          refreshInsights()
          refreshTasks()
        })
      })
    }

    // Check for presentation mode: ?present=true
    const presentParam = urlParams.get('present')
    if (presentParam === 'true') {
      document.body.classList.add('presentation-mode')
    }
  }, [])

  useEffect(() => {
    let mounted = true

    const loadInitialData = async () => {
      setLoading(true)
      setError(null)

      try {
        const [insightsData, tasksData] = await Promise.all([getInsights(), getTasks()])
        if (!mounted) return

        setInsights(Array.isArray(insightsData) ? insightsData : [])
        setTasks(Array.isArray(tasksData) ? tasksData : [])
      } catch (err) {
        if (!mounted) return
        setError(err?.message || 'Failed to load dashboard data')
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadInitialData()

    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    const savedDomain = getCurrentDomain()
    setCurrentDomain(savedDomain)
  }, [])

  useEffect(() => {
    document.documentElement.style.setProperty('--primary-color', config.primaryColor)
  }, [currentDomain, config.primaryColor])

  useEffect(() => {
    const storedTheme = window.localStorage.getItem('smarttask-theme')
    if (storedTheme === 'light' || storedTheme === 'dark') {
      setTheme(storedTheme)
      document.documentElement.setAttribute('data-theme', storedTheme)
      return
    }

    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)')?.matches
    const nextTheme = prefersDark ? 'dark' : 'light'
    setTheme(nextTheme)
    document.documentElement.setAttribute('data-theme', nextTheme)
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    window.localStorage.setItem('smarttask-theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  const handleDomainChange = (newDomain) => {
    setCurrentDomain(newDomain)
    setDomain(newDomain)
    refreshInsights()
  }

  /**
   * Handle task creation from chat and refresh dependent data.
   *
   * @param {object} createdTask - Newly created task object.
   */
  const handleTaskCreated = (createdTask) => {
    if (createdTask && typeof createdTask === 'object') {
      setTasks((prev) => {
        const exists = prev.some((task) => String(task.id) === String(createdTask.id))
        return exists ? prev : [createdTask, ...prev]
      })
    }

    // Ensure insights stay in sync with newly created tasks.
    refreshInsights()
  }

  const handleRefreshData = async () => {
    await Promise.all([refreshInsights(), refreshTasks()])
  }

  return (
    <div className='min-h-screen bg-slate-100 text-slate-900'>
      <header className='sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur'>
        <div className='mx-auto flex w-full max-w-[1600px] items-center justify-between px-4 py-3 sm:px-6'>
          <div className='flex items-center gap-2'>
            {logoLoadError ? (
              <span className='text-2xl' aria-hidden='true'>
                {config.icon}
              </span>
            ) : (
              <img
                src={headerLogo}
                alt='Dark Energy logo'
                className='h-10 w-10 rounded-md object-cover'
                onError={() => setLogoLoadError(true)}
              />
            )}
            <div>
              <h1 className='text-base font-semibold text-slate-900 sm:text-lg'>{config.name}</h1>
              <p className='text-xs text-slate-500'>{config.tagline}</p>
            </div>
          </div>

          <DomainSwitcher currentDomain={currentDomain} onDomainChange={handleDomainChange} />

          <div className='flex items-center gap-2'>
            <button
              type='button'
              onClick={toggleTheme}
              className='rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50'
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </button>
            <button
              type='button'
              onClick={() => setSidebarOpen((prev) => !prev)}
              className='rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 lg:hidden'
            >
              {sidebarOpen ? 'Hide Insights' : 'Show Insights'}
            </button>
            <div className='rounded-full bg-secondary-100 px-3 py-1 text-xs font-medium text-secondary-700'>
              User: default_user
            </div>
          </div>
        </div>
      </header>

      <main className='mx-auto grid w-full max-w-[1600px] grid-cols-1 gap-4 p-4 sm:p-6 lg:grid-cols-[300px_minmax(0,1fr)]'>
        <aside className={`${sidebarOpen ? 'block' : 'hidden'} min-h-[300px] lg:block lg:h-[calc(100vh-128px)]`}>
          <InsightsPanel insights={insights} onRefresh={refreshInsights} />
        </aside>

        <section className='flex min-h-[70vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:h-[calc(100vh-128px)]'>
          <div className='border-b border-slate-200 p-3 sm:p-4'>
            <div className='mb-3 flex items-center justify-between'>
              <div className='inline-flex rounded-lg bg-slate-100 p-1'>
                <button
                  type='button'
                  onClick={() => setActiveTab('chat')}
                  className={`rounded-md px-4 py-2 text-sm font-medium transition-all ${
                    activeTab === 'chat'
                      ? 'bg-primary-600 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Chat
                </button>
                <button
                  type='button'
                  onClick={() => setActiveTab('tasks')}
                  className={`rounded-md px-4 py-2 text-sm font-medium transition-all ${
                    activeTab === 'tasks'
                      ? 'bg-primary-600 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Tasks
                </button>
              </div>

              {activeTab === 'tasks' && (
                <button
                  type='button'
                  onClick={() => setShowTaskForm(true)}
                  className='rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 transition'
                >
                  + Create Task
                </button>
              )}
            </div>

            {error ? (
              <p className='mt-2 text-xs text-danger-600'>⚠️ {error}</p>
            ) : null}
          </div>

          <div className='min-h-0 flex-1 p-3 sm:p-4'>
            {loading ? (
              <div className='flex h-full items-center justify-center text-sm text-slate-500'>
                Loading {config.name} workspace...
              </div>
            ) : activeTab === 'chat' ? (
              <div className='h-full animate-fadeIn'>
                <ChatInterface
                  onTaskCreated={handleTaskCreated}
                  welcomeMessage={config.welcomeMessage}
                  examplePrompts={config.examplePrompts}
                  placeholderText={config.placeholderText}
                />
              </div>
            ) : (
              <div className='h-full animate-fadeIn'>
                <TaskList
                  tasks={tasks}
                  onTasksChange={(nextTasks) => {
                    setTasks(nextTasks)
                    refreshInsights()
                  }}
                />
              </div>
            )}
          </div>
        </section>
      </main>

      <DemoControls
        currentDomain={currentDomain}
        onDomainChange={handleDomainChange}
        onRefreshData={handleRefreshData}
        examplePrompts={config.examplePrompts}
      />

      {/* Task Form Modal */}
      {showTaskForm && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'>
          <div className='w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg bg-white shadow-lg'>
            <TaskForm
              onTaskCreated={(createdTask) => {
                handleTaskCreated(createdTask)
                setShowTaskForm(false)
              }}
              onClose={() => setShowTaskForm(false)}
            />
          </div>
        </div>
      )}
    </div>
  )
}
