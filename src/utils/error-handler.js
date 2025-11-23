/**
 * Error handling and logging utility
 * Provides centralized error handling, logging, and user feedback
 */
import { eventBus } from './event-bus.js'

/**
 * Application error class
 */
export class AppError extends Error {
  constructor(code, message, details = null, timestamp = new Date()) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.details = details
    this.timestamp = timestamp
  }

  /**
   * Convert error to JSON
   * @returns {Object} Error object
   */
  toJSON() {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      details: this.details,
      timestamp: this.timestamp,
      stack: this.stack
    }
  }
}

/**
 * Error codes enumeration
 */
export const ErrorCode = {
  // File handling errors
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
  CORRUPTED_FILE: 'CORRUPTED_FILE',
  DUPLICATE_PHOTO: 'DUPLICATE_PHOTO',
  
  // Database errors
  ALBUM_NOT_FOUND: 'ALBUM_NOT_FOUND',
  PHOTO_NOT_FOUND: 'PHOTO_NOT_FOUND',
  STORAGE_QUOTA_EXCEEDED: 'STORAGE_QUOTA_EXCEEDED',
  DATABASE_ERROR: 'DATABASE_ERROR',
  
  // Network and system errors
  NETWORK_ERROR: 'NETWORK_ERROR',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  
  // Validation errors
  INVALID_INPUT: 'INVALID_INPUT',
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  
  // General errors
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
  OPERATION_CANCELLED: 'OPERATION_CANCELLED'
}

/**
 * Logger utility
 */
export class Logger {
  constructor() {
    this.levels = {
      ERROR: 0,
      WARN: 1,
      INFO: 2,
      DEBUG: 3
    }
    this.currentLevel = this.levels.INFO
    this.logs = []
    this.maxLogs = 1000
  }

  /**
   * Set the log level
   * @param {number} level - Log level
   */
  setLevel(level) {
    this.currentLevel = level
  }

  /**
   * Log an error message
   * @param {string} message - Log message
   * @param {any} data - Additional data
   */
  error(message, data = null) {
    this.log('ERROR', message, data)
  }

  /**
   * Log a warning message
   * @param {string} message - Log message
   * @param {any} data - Additional data
   */
  warn(message, data = null) {
    this.log('WARN', message, data)
  }

  /**
   * Log an info message
   * @param {string} message - Log message
   * @param {any} data - Additional data
   */
  info(message, data = null) {
    this.log('INFO', message, data)
  }

  /**
   * Log a debug message
   * @param {string} message - Log message
   * @param {any} data - Additional data
   */
  debug(message, data = null) {
    this.log('DEBUG', message, data)
  }

  /**
   * Internal log method
   * @param {string} level - Log level
   * @param {string} message - Log message
   * @param {any} data - Additional data
   */
  log(level, message, data = null) {
    const levelValue = this.levels[level]
    
    if (levelValue <= this.currentLevel) {
      const logEntry = {
        level,
        message,
        data,
        timestamp: new Date().toISOString()
      }

      // Add to memory log
      this.logs.push(logEntry)
      if (this.logs.length > this.maxLogs) {
        this.logs = this.logs.slice(-this.maxLogs)
      }

      // Console output
      const consoleMethod = level.toLowerCase()
      if (console[consoleMethod]) {
        console[consoleMethod](`[${level}] ${message}`, data || '')
      }

      // Emit log event for external handling
      eventBus.emit('log', logEntry)
    }
  }

  /**
   * Get all logs
   * @returns {Array} Array of log entries
   */
  getLogs() {
    return [...this.logs]
  }

  /**
   * Get logs by level
   * @param {string} level - Log level
   * @returns {Array} Array of log entries
   */
  getLogsByLevel(level) {
    return this.logs.filter(log => log.level === level)
  }

  /**
   * Clear all logs
   */
  clearLogs() {
    this.logs = []
  }

  /**
   * Export logs to string
   * @returns {string} Formatted log string
   */
  exportLogs() {
    return this.logs
      .map(log => `[${log.timestamp}] ${log.level}: ${log.message} ${JSON.stringify(log.data)}`)
      .join('\n')
  }
}

/**
 * Error handler class
 */
export class ErrorHandler {
  constructor() {
    this.logger = new Logger()
    this.setupGlobalHandlers()
  }

  /**
   * Setup global error handlers
   */
  setupGlobalHandlers() {
    // Unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.handleError(
        new AppError(ErrorCode.UNKNOWN_ERROR, event.reason?.message || 'Unhandled promise rejection'),
        { promise: event.promise, reason: event.reason }
      )
      event.preventDefault()
    })

    // Uncaught errors
    window.addEventListener('error', (event) => {
      this.handleError(
        new AppError(ErrorCode.UNKNOWN_ERROR, event.message || 'Uncaught error'),
        { 
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
          error: event.error
        }
      )
    })
  }

  /**
   * Handle an error
   * @param {Error|AppError} error - Error to handle
   * @param {Object} context - Additional context
   */
  handleError(error, context = {}) {
    const appError = error instanceof AppError ? error : 
      new AppError(ErrorCode.UNKNOWN_ERROR, error.message || 'Unknown error', error)

    // Log the error
    this.logger.error(appError.message, {
      code: appError.code,
      details: appError.details,
      context,
      stack: appError.stack
    })

    // Emit error event for UI feedback
    eventBus.emit('error', {
      error: appError,
      context,
      userMessage: this.getUserFriendlyMessage(appError),
      severity: this.getErrorSeverity(appError)
    })

    return appError
  }

  /**
   * Create a user-friendly error message
   * @param {AppError} error - Application error
   * @returns {string} User-friendly message
   */
  getUserFriendlyMessage(error) {
    const messages = {
      [ErrorCode.FILE_TOO_LARGE]: 'The file is too large. Please select a file smaller than 100MB.',
      [ErrorCode.INVALID_FILE_TYPE]: 'Invalid file type. Please select a valid image file.',
      [ErrorCode.CORRUPTED_FILE]: 'The file appears to be corrupted and cannot be processed.',
      [ErrorCode.DUPLICATE_PHOTO]: 'This photo has already been added to your collection.',
      [ErrorCode.ALBUM_NOT_FOUND]: 'The requested album was not found.',
      [ErrorCode.PHOTO_NOT_FOUND]: 'The requested photo was not found.',
      [ErrorCode.STORAGE_QUOTA_EXCEEDED]: 'Storage quota exceeded. Please delete some files to free up space.',
      [ErrorCode.DATABASE_ERROR]: 'A database error occurred. Please try again.',
      [ErrorCode.PERMISSION_DENIED]: 'Permission denied. Please check your browser settings.',
      [ErrorCode.NETWORK_ERROR]: 'Network error. Please check your connection and try again.',
      [ErrorCode.INVALID_INPUT]: 'Invalid input provided. Please check your input and try again.',
      [ErrorCode.OPERATION_CANCELLED]: 'The operation was cancelled.',
      [ErrorCode.UNKNOWN_ERROR]: 'An unexpected error occurred. Please try again.'
    }

    return messages[error.code] || messages[ErrorCode.UNKNOWN_ERROR]
  }

  /**
   * Get error severity level
   * @param {AppError} error - Application error
   * @returns {string} Severity level ('low', 'medium', 'high', 'critical')
   */
  getErrorSeverity(error) {
    const highSeverityErrors = [
      ErrorCode.STORAGE_QUOTA_EXCEEDED,
      ErrorCode.DATABASE_ERROR
    ]

    const criticalErrors = [
      ErrorCode.PERMISSION_DENIED
    ]

    if (criticalErrors.includes(error.code)) {
      return 'critical'
    } else if (highSeverityErrors.includes(error.code)) {
      return 'high'
    } else {
      return 'medium'
    }
  }

  /**
   * Show error to user
   * @param {AppError} error - Application error
   * @param {Object} options - Display options
   */
  showErrorToUser(error, options = {}) {
    const {
      duration = 5000,
      showDetails = false,
      action = null
    } = options

    const message = this.getUserFriendlyMessage(error)
    const severity = this.getErrorSeverity(error)

    eventBus.emit('show-error', {
      message,
      severity,
      duration,
      showDetails,
      action,
      error
    })
  }

  /**
   * Create a specific error type
   * @param {string} code - Error code
   * @param {string} message - Error message
   * @param {any} details - Additional details
   * @returns {AppError} Application error
   */
  createError(code, message, details = null) {
    return new AppError(code, message, details)
  }

  /**
   * Wrap async function with error handling
   * @param {Function} fn - Async function to wrap
   * @returns {Function} Wrapped function
   */
  wrapAsync(fn) {
    return async (...args) => {
      try {
        return await fn(...args)
      } catch (error) {
        this.handleError(error, { function: fn.name, args })
        throw error
      }
    }
  }

  /**
   * Get logger instance
   * @returns {Logger} Logger instance
   */
  getLogger() {
    return this.logger
  }
}

// Export singleton instances
export const errorHandler = new ErrorHandler()
export const logger = errorHandler.getLogger()

// Convenience functions
export const handleError = (error, context) => errorHandler.handleError(error, context)
export const createError = (code, message, details) => errorHandler.createError(code, message, details)