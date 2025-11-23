/**
 * Event Bus system for component communication
 * Implements a simple publish-subscribe pattern for decoupled communication
 */
export class EventBus {
  constructor() {
    this.events = new Map()
  }

  /**
   * Subscribe to an event
   * @param {string} eventType - Event type to subscribe to
   * @param {Function} handler - Event handler function
   * @returns {Function} Unsubscribe function
   */
  on(eventType, handler) {
    if (!this.events.has(eventType)) {
      this.events.set(eventType, [])
    }
    
    const handlers = this.events.get(eventType)
    handlers.push(handler)

    // Return unsubscribe function
    return () => {
      const index = handlers.indexOf(handler)
      if (index > -1) {
        handlers.splice(index, 1)
      }
    }
  }

  /**
   * Subscribe to an event (alias for 'on')
   * @param {string} eventType - Event type to subscribe to
   * @param {Function} handler - Event handler function
   * @returns {Function} Unsubscribe function
   */
  addEventListener(eventType, handler) {
    return this.on(eventType, handler)
  }

  /**
   * Unsubscribe from an event
   * @param {string} eventType - Event type to unsubscribe from
   * @param {Function} handler - Handler function to remove
   * @returns {boolean} Whether the handler was found and removed
   */
  off(eventType, handler) {
    if (!this.events.has(eventType)) {
      return false
    }

    const handlers = this.events.get(eventType)
    const index = handlers.indexOf(handler)
    
    if (index > -1) {
      handlers.splice(index, 1)
      return true
    }
    
    return false
  }

  /**
   * Unsubscribe from an event (alias for 'off')
   * @param {string} eventType - Event type to unsubscribe from
   * @param {Function} handler - Handler function to remove
   * @returns {boolean} Whether the handler was found and removed
   */
  removeEventListener(eventType, handler) {
    return this.off(eventType, handler)
  }

  /**
   * Emit an event to all subscribers
   * @param {string} eventType - Event type to emit
   * @param {*} event - Event data
   */
  emit(eventType, event) {
    if (!this.events.has(eventType)) {
      return
    }

    const handlers = this.events.get(eventType)
    
    // Execute handlers asynchronously to prevent blocking
    setTimeout(() => {
      handlers.forEach(handler => {
        try {
          handler(event)
        } catch (error) {
          console.error(`Error in event handler for ${eventType}:`, error)
        }
      })
    }, 0)
  }

  /**
   * Emit an event (alias for 'emit')
   * @param {string} eventType - Event type to emit
   * @param {*} event - Event data
   */
  dispatch(eventType, event) {
    this.emit(eventType, event)
  }

  /**
   * Subscribe to an event for one-time execution
   * @param {string} eventType - Event type to subscribe to
   * @param {Function} handler - Event handler function
   * @returns {Function} Unsubscribe function
   */
  once(eventType, handler) {
    const onceHandler = (event) => {
      handler(event)
      this.off(eventType, onceHandler)
    }
    
    return this.on(eventType, onceHandler)
  }

  /**
   * Remove all subscribers for an event type
   * @param {string} eventType - Event type to clear
   */
  clear(eventType) {
    this.events.delete(eventType)
  }

  /**
   * Remove all subscribers for all events
   */
  clearAll() {
    this.events.clear()
  }

  /**
   * Get the number of subscribers for an event type
   * @param {string} eventType - Event type
   * @returns {number} Number of subscribers
   */
  listenerCount(eventType) {
    return this.events.has(eventType) ? this.events.get(eventType).length : 0
  }

  /**
   * Get all event types that have subscribers
   * @returns {Array<string>} Array of event types
   */
  eventNames() {
    return Array.from(this.events.keys())
  }

  /**
   * Create a namespaced event bus
   * @param {string} namespace - Namespace for events
   * @returns {EventBus} Namespaced event bus
   */
  namespace(namespace) {
    return new NamespacedEventBus(this, namespace)
  }
}

/**
 * Namespaced EventBus that prefixes all event types
 */
class NamespacedEventBus extends EventBus {
  constructor(parentBus, namespace) {
    super()
    this.parentBus = parentBus
    this.namespace = namespace
  }

  on(eventType, handler) {
    const namespacedEvent = `${this.namespace}:${eventType}`
    return this.parentBus.on(namespacedEvent, handler)
  }

  off(eventType, handler) {
    const namespacedEvent = `${this.namespace}:${eventType}`
    return this.parentBus.off(namespacedEvent, handler)
  }

  emit(eventType, event) {
    const namespacedEvent = `${this.namespace}:${eventType}`
    this.parentBus.emit(namespacedEvent, event)
  }

  once(eventType, handler) {
    const namespacedEvent = `${this.namespace}:${eventType}`
    return this.parentBus.once(namespacedEvent, handler)
  }

  clear(eventType) {
    const namespacedEvent = `${this.namespace}:${eventType}`
    this.parentBus.clear(namespacedEvent)
  }

  listenerCount(eventType) {
    const namespacedEvent = `${this.namespace}:${eventType}`
    return this.parentBus.listenerCount(namespacedEvent)
  }

  clearAll() {
    const eventNames = this.parentBus.eventNames()
    const namespacedEvents = eventNames.filter(name => name.startsWith(`${this.namespace}:`))
    namespacedEvents.forEach(event => this.parentBus.clear(event))
  }
}

// Export singleton instance
export const eventBus = new EventBus()

// Export class for creating additional instances
export { EventBus, NamespacedEventBus }