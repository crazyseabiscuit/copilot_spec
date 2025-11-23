/**
 * Performance monitoring utility for tracking application performance
 */
export class PerformanceMonitor {
  constructor() {
    this.metrics = []
    this.observers = []
    this.setupObservers()
  }

  /**
   * Setup performance observers
   */
  setupObservers() {
    // Observe navigation timing
    if ('PerformanceObserver' in window) {
      const navObserver = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          this.recordMetric('navigation', entry.duration, {
            name: entry.name,
            type: entry.entryType
          })
        })
      })
      navObserver.observe({ entryTypes: ['navigation'] })

      // Observe resource timing
      const resourceObserver = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          this.recordMetric('resource', entry.duration, {
            name: entry.name,
            type: 'resource'
          })
        })
      })
      resourceObserver.observe({ entryTypes: ['resource'] })
    }
  }

  /**
   * Start measuring an operation
   * @param {string} operation - Operation name
   * @returns {function} - Function to call to end measurement
   */
  startOperation(operation) {
    const startTime = performance.now()
    return () => this.endOperation(operation, startTime)
  }

  /**
   * End measuring an operation
   * @param {string} operation - Operation name
   * @param {number} startTime - Start time
   */
  endOperation(operation, startTime) {
    const duration = performance.now() - startTime
    this.recordMetric(operation, duration)
    return duration
  }

  /**
   * Record a performance metric
   * @param {string} operation - Operation name
   * @param {number} duration - Duration in milliseconds
   * @param {object} metadata - Additional metadata
   */
  recordMetric(operation, duration, metadata = {}) {
    const metric = {
      operation,
      duration,
      timestamp: new Date().toISOString(),
      memoryUsed: this.getMemoryUsage(),
      ...metadata
    }

    this.metrics.push(metric)

    // Keep only last 1000 metrics to prevent memory leaks
    if (this.metrics.length > 1000) {
      this.metrics = this.metrics.slice(-1000)
    }

    return metric
  }

  /**
   * Get current memory usage if available
   * @returns {number} Memory usage in MB
   */
  getMemoryUsage() {
    if ('memory' in performance) {
      return Math.round(performance.memory.usedJSHeapSize / 1024 / 1024 * 100) / 100
    }
    return null
  }

  /**
   * Get all recorded metrics
   * @returns {Array} Array of metrics
   */
  getMetrics() {
    return [...this.metrics]
  }

  /**
   * Get metrics for a specific operation
   * @param {string} operation - Operation name
   * @returns {Array} Array of metrics for the operation
   */
  getMetricsByOperation(operation) {
    return this.metrics.filter(metric => metric.operation === operation)
  }

  /**
   * Clear all metrics
   */
  clearMetrics() {
    this.metrics = []
  }

  /**
   * Get performance summary
   * @returns {object} Performance summary
   */
  getSummary() {
    if (this.metrics.length === 0) {
      return { totalOperations: 0 }
    }

    const durations = this.metrics.map(m => m.duration)
    return {
      totalOperations: this.metrics.length,
      averageDuration: durations.reduce((a, b) => a + b, 0) / durations.length,
      minDuration: Math.min(...durations),
      maxDuration: Math.max(...durations),
      currentMemoryUsage: this.getMemoryUsage()
    }
  }
}

// Export singleton instance
export const performanceMonitor = new PerformanceMonitor()