/**
 * Application configuration management
 * Handles environment settings and user preferences
 */
import { databaseService } from '../services/database.js'
import { eventBus } from './event-bus.js'
import { logger } from './error-handler.js'

/**
 * Default application configuration
 */
const DEFAULT_CONFIG = {
  // Database settings
  databaseName: 'PhotoAlbumDB',
  databaseVersion: 1,
  
  // File handling
  maxFileSize: 100 * 1024 * 1024, // 100MB
  supportedMimeTypes: [
    'image/jpeg',
    'image/jpg', 
    'image/png',
    'image/webp',
    'image/gif',
    'image/bmp'
  ],
  thumbnailSize: {
    width: 300,
    height: 300,
    quality: 0.8
  },
  
  // Performance settings
  batchSize: 5, // Number of files to process simultaneously
  virtualScrolling: {
    bufferSize: 10,
    itemHeight: 250
  },
  cache: {
    maxMemoryUsage: 100 * 1024 * 1024, // 100MB
    maxCachedThumbnails: 500
  },
  
  // Search settings
  searchDebounceMs: 300,
  maxSearchResults: 100,
  
  // UI settings
  theme: {
    light: {
      primary: '#007bff',
      secondary: '#6c757d',
      background: '#ffffff',
      surface: '#f8f9fa',
      text: '#212529',
      border: '#dee2e6'
    },
    dark: {
      primary: '#0d6efd',
      secondary: '#6c757d',
      background: '#121212',
      surface: '#1e1e1e',
      text: '#ffffff',
      border: '#404040'
    }
  },
  
  // Development settings
  debug: false,
  enablePerformanceMonitoring: false
}

/**
 * Configuration manager class
 */
export class Config {
  constructor() {
    this.config = { ...DEFAULT_CONFIG }
    this.userPreferences = null
    this.isLoaded = false
  }

  /**
   * Initialize configuration
   * @returns {Promise<void>}
   */
  async init() {
    try {
      // Load user preferences from database
      await this.loadUserPreferences()
      
      // Apply user preferences to config
      this.applyUserPreferences()
      
      this.isLoaded = true
      logger.info('Configuration loaded successfully')
      
      // Emit config loaded event
      eventBus.emit('config-loaded', this.config)
    } catch (error) {
      logger.error('Failed to load configuration', error)
      this.isLoaded = true // Continue with defaults
    }
  }

  /**
   * Load user preferences from database
   * @returns {Promise<void>}
   */
  async loadUserPreferences() {
    try {
      await databaseService.init()
      this.userPreferences = await databaseService.get('preferences', 'preferences')
    } catch (error) {
      logger.warn('Could not load user preferences, using defaults', error)
      this.userPreferences = this.createDefaultPreferences()
    }
  }

  /**
   * Create default user preferences
   * @returns {Object} Default preferences
   */
  createDefaultPreferences() {
    return {
      id: 'preferences',
      theme: 'auto',
      thumbnailSize: 250,
      autoAlbumCreation: true,
      dateGrouping: 'daily',
      defaultView: 'albums',
      lastModified: new Date().toISOString()
    }
  }

  /**
   * Apply user preferences to configuration
   */
  applyUserPreferences() {
    if (!this.userPreferences) return

    // Apply theme preference
    if (this.userPreferences.theme && this.userPreferences.theme !== 'auto') {
      this.config.currentTheme = this.userPreferences.theme
    }

    // Apply thumbnail size
    if (this.userPreferences.thumbnailSize) {
      this.config.thumbnailSize = {
        ...this.config.thumbnailSize,
        width: this.userPreferences.thumbnailSize,
        height: this.userPreferences.thumbnailSize
      }
    }
  }

  /**
   * Get configuration value
   * @param {string} path - Configuration path (dot notation)
   * @param {*} defaultValue - Default value if not found
   * @returns {*} Configuration value
   */
  get(path, defaultValue = null) {
    const keys = path.split('.')
    let current = this.config

    for (const key of keys) {
      if (current && typeof current === 'object' && key in current) {
        current = current[key]
      } else {
        return defaultValue
      }
    }

    return current
  }

  /**
   * Set configuration value
   * @param {string} path - Configuration path (dot notation)
   * @param {*} value - Value to set
   */
  set(path, value) {
    const keys = path.split('.')
    const lastKey = keys.pop()
    let current = this.config

    for (const key of keys) {
      if (!(key in current) || typeof current[key] !== 'object') {
        current[key] = {}
      }
      current = current[key]
    }

    current[lastKey] = value
  }

  /**
   * Get user preference value
   * @param {string} key - Preference key
   * @param {*} defaultValue - Default value if not found
   * @returns {*} Preference value
   */
  getPreference(key, defaultValue = null) {
    return this.userPreferences && key in this.userPreferences 
      ? this.userPreferences[key] 
      : defaultValue
  }

  /**
   * Set user preference value
   * @param {string} key - Preference key
   * @param {*} value - Value to set
   * @returns {Promise<void>}
   */
  async setPreference(key, value) {
    if (!this.userPreferences) {
      this.userPreferences = this.createDefaultPreferences()
    }

    this.userPreferences[key] = value
    this.userPreferences.lastModified = new Date().toISOString()

    try {
      await databaseService.init()
      await databaseService.update('preferences', this.userPreferences)
      
      // Apply preference to config
      this.applyUserPreferences()
      
      // Emit preference change event
      eventBus.emit('preference-changed', { key, value })
      
      logger.info(`Preference updated: ${key} = ${value}`)
    } catch (error) {
      logger.error('Failed to save user preference', error)
      throw error
    }
  }

  /**
   * Get current theme
   * @returns {string} Current theme ('light', 'dark', 'auto')
   */
  getCurrentTheme() {
    const userTheme = this.getPreference('theme', 'auto')
    
    if (userTheme === 'auto') {
      return this.getSystemTheme()
    }
    
    return userTheme
  }

  /**
   * Get system theme
   * @returns {string} System theme ('light', 'dark')
   */
  getSystemTheme() {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark'
    }
    return 'light'
  }

  /**
   * Get theme configuration
   * @returns {Object} Theme configuration
   */
  getThemeConfig() {
    const currentTheme = this.getCurrentTheme()
    return this.config.theme[currentTheme]
  }

  /**
   * Check if feature is enabled
   * @param {string} feature - Feature name
   * @returns {boolean} Whether feature is enabled
   */
  isFeatureEnabled(feature) {
    return this.get(`features.${feature}`, false)
  }

  /**
   * Get performance settings
   * @returns {Object} Performance configuration
   */
  getPerformanceConfig() {
    return {
      batchSize: this.get('batchSize'),
      virtualScrolling: this.get('virtualScrolling'),
      cache: this.get('cache'),
      enableMonitoring: this.get('enablePerformanceMonitoring')
    }
  }

  /**
   * Get search configuration
   * @returns {Object} Search configuration
   */
  getSearchConfig() {
    return {
      debounceMs: this.get('searchDebounceMs'),
      maxResults: this.get('maxSearchResults')
    }
  }

  /**
   * Export configuration
   * @returns {Object} Complete configuration
   */
  export() {
    return {
      config: this.config,
      userPreferences: this.userPreferences,
      isLoaded: this.isLoaded
    }
  }

  /**
   * Reset configuration to defaults
   * @returns {Promise<void>}
   */
  async reset() {
    this.config = { ...DEFAULT_CONFIG }
    this.userPreferences = this.createDefaultPreferences()
    
    try {
      await databaseService.init()
      await databaseService.update('preferences', this.userPreferences)
      logger.info('Configuration reset to defaults')
      
      eventBus.emit('config-reset')
    } catch (error) {
      logger.error('Failed to reset configuration', error)
      throw error
    }
  }

  /**
   * Check if configuration is loaded
   * @returns {boolean} Whether configuration is loaded
   */
  ready() {
    return this.isLoaded
  }

  /**
   * Get supported MIME types
   * @returns {Array<string>} Supported MIME types
   */
  getSupportedMimeTypes() {
    return this.get('supportedMimeTypes', [])
  }

  /**
   * Get thumbnail configuration
   * @returns {Object} Thumbnail configuration
   */
  getThumbnailConfig() {
    return this.get('thumbnailSize')
  }

  /**
   * Get database configuration
   * @returns {Object} Database configuration
   */
  getDatabaseConfig() {
    return {
      name: this.get('databaseName'),
      version: this.get('databaseVersion')
    }
  }
}

// Export singleton instance
export const config = new Config()

// Export default config for reference
export { DEFAULT_CONFIG }