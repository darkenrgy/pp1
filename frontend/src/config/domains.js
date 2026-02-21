/**
 * @typedef {"general" | "research"} DomainName
 */

/**
 * @typedef {Object} DomainConfig
 * @property {string} name - Product/application display name.
 * @property {string} tagline - Short subtitle shown in UI.
 * @property {string} primaryColor - Hex color used for domain accenting.
 * @property {string} icon - Emoji/icon representing the domain.
 * @property {string} welcomeMessage - Default assistant greeting.
 * @property {string[]} examplePrompts - Starter prompts shown to the user.
 * @property {string[]} categories - Domain-specific task/research categories.
 * @property {string} placeholderText - Input placeholder text.
 */

/**
 * Storage key used for persisting selected domain in localStorage.
 * @type {string}
 */
const DOMAIN_STORAGE_KEY = 'smarttask-domain'

/**
 * Domain configurations for SmartTask AI modes.
 *
 * @type {Record<DomainName, DomainConfig>}
 */
export const domains = {
  general: {
    name: 'SmartTask AI',
    tagline: 'Your AI-powered personal assistant',
    primaryColor: '#3B82F6',
    icon: '🤖',
    welcomeMessage: "Hi! I'm SmartTask AI. Tell me what you need to do!",
    examplePrompts: [
      'Remind me to call mom tomorrow at 3pm',
      'Schedule team meeting next Thursday at 2pm',
      'Buy groceries this weekend',
    ],
    categories: ['personal', 'work', 'health', 'shopping', 'social'],
    placeholderText: "Type your task... (e.g., 'Call dentist tomorrow at 3pm')",
  },

  research: {
    name: 'ResearchMate AI',
    tagline: 'AI assistant for researchers and academics',
    primaryColor: '#7C3AED',
    icon: '🔬',
    welcomeMessage:
      "Hi! I'm ResearchMate. Tell me about your papers, experiments, or deadlines!",
    examplePrompts: [
      'Add paper: Attention Is All You Need by Vaswani 2017',
      'Log experiment: BERT on IMDB achieved 94% accuracy',
      'NeurIPS deadline is May 15th, help me plan',
      'What experiments did I run this week?',
    ],
    categories: ['papers', 'experiments', 'writing', 'deadlines', 'meetings', 'review'],
    placeholderText: "Try: 'Add paper: BERT by Devlin 2019' or 'Log experiment...'",
  },
}

/**
 * Get the currently selected domain from localStorage.
 *
 * Falls back to `general` if no domain is stored, storage is unavailable,
 * or the stored value is invalid.
 *
 * @returns {DomainName} Active domain name.
 */
export function getCurrentDomain() {
  try {
    const stored = window?.localStorage?.getItem(DOMAIN_STORAGE_KEY)
    if (stored && Object.prototype.hasOwnProperty.call(domains, stored)) {
      return /** @type {DomainName} */ (stored)
    }
  } catch {
    // Ignore storage access errors and use default domain.
  }

  return 'general'
}

/**
 * Persist the selected domain in localStorage.
 *
 * Invalid domain names are ignored.
 *
 * @param {string} domainName - Domain key to store.
 * @returns {void}
 */
export function setDomain(domainName) {
  if (!Object.prototype.hasOwnProperty.call(domains, domainName)) {
    return
  }

  try {
    window?.localStorage?.setItem(DOMAIN_STORAGE_KEY, domainName)
  } catch {
    // Ignore storage access errors.
  }
}

/**
 * Resolve a domain configuration by name.
 *
 * Returns `general` config when an unknown/empty domain is provided.
 *
 * @param {string} domainName - Requested domain key.
 * @returns {DomainConfig} Domain configuration object.
 */
export function getDomainConfig(domainName) {
  if (Object.prototype.hasOwnProperty.call(domains, domainName)) {
    return domains[/** @type {DomainName} */ (domainName)]
  }

  return domains.general
}
