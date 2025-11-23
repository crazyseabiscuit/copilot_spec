/**
 * IndexedDB database service for photo album application
 * Handles all database operations and migrations
 */
export class DatabaseService {
  constructor() {
    this.dbName = 'PhotoAlbumDB'
    this.dbVersion = 1
    this.db = null
  }

  /**
   * Initialize the database
   * @returns {Promise<void>}
   */
  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion)

      request.onerror = (event) => {
        reject(new Error(`Database error: ${event.target.error}`))
      }

      request.onsuccess = (event) => {
        this.db = event.target.result
        resolve()
      }

      request.onupgradeneeded = (event) => {
        const db = event.target.result
        this.setupObjectStores(db)
      }
    })
  }

  /**
   * Setup object stores for the database
   * @param {IDBDatabase} db - Database instance
   */
  setupObjectStores(db) {
    // Photos store
    if (!db.objectStoreNames.contains('photos')) {
      const photosStore = db.createObjectStore('photos', { keyPath: 'id' })
      photosStore.createIndex('by-dateTaken', 'dateTaken')
      photosStore.createIndex('by-dateAdded', 'dateAdded')
      photosStore.createIndex('by-hash', 'hash', { unique: true })
      photosStore.createIndex('by-filename', 'filename')
    }

    // Albums store
    if (!db.objectStoreNames.contains('albums')) {
      const albumsStore = db.createObjectStore('albums', { keyPath: 'id' })
      albumsStore.createIndex('by-sortOrder', 'sortOrder')
      albumsStore.createIndex('by-dateCreated', 'dateCreated')
      albumsStore.createIndex('by-dateRange', ['dateStart', 'dateEnd'])
    }

    // AlbumPhotos junction store
    if (!db.objectStoreNames.contains('albumPhotos')) {
      const albumPhotosStore = db.createObjectStore('albumPhotos', { keyPath: ['albumId', 'photoId'] })
      albumPhotosStore.createIndex('by-album', 'albumId')
      albumPhotosStore.createIndex('by-photo', 'photoId')
      albumPhotosStore.createIndex('by-dateAdded', 'dateAdded')
    }

    // Preferences store
    if (!db.objectStoreNames.contains('preferences')) {
      db.createObjectStore('preferences', { keyPath: 'id' })
    }
  }

  /**
   * Generic method to get all records from a store
   * @param {string} storeName - Name of the object store
   * @returns {Promise<Array>} Array of records
   */
  async getAll(storeName) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readonly')
      const store = transaction.objectStore(storeName)
      const request = store.getAll()

      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  }

  /**
   * Generic method to get a record by ID
   * @param {string} storeName - Name of the object store
   * @param {string|number} id - Record ID
   * @returns {Promise<object|null>} Record or null if not found
   */
  async get(storeName, id) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readonly')
      const store = transaction.objectStore(storeName)
      const request = store.get(id)

      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error)
    })
  }

  /**
   * Generic method to add a record
   * @param {string} storeName - Name of the object store
   * @param {object} data - Data to add
   * @returns {Promise<string>} ID of the added record
   */
  async add(storeName, data) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.add(data)

      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  }

  /**
   * Generic method to update a record
   * @param {string} storeName - Name of the object store
   * @param {object} data - Data to update
   * @returns {Promise<void>}
   */
  async update(storeName, data) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.put(data)

      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  }

  /**
   * Generic method to delete a record
   * @param {string} storeName - Name of the object store
   * @param {string|number} id - Record ID
   * @returns {Promise<void>}
   */
  async delete(storeName, id) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.delete(id)

      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  }

  /**
   * Get all records by index
   * @param {string} storeName - Name of the object store
   * @param {string} indexName - Name of the index
   * @param {any} query - Query for the index
   * @returns {Promise<Array>} Array of matching records
   */
  async getAllByIndex(storeName, indexName, query) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readonly')
      const store = transaction.objectStore(storeName)
      const index = store.index(indexName)
      const request = index.getAll(query)

      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  }

  /**
   * Close the database connection
   */
  close() {
    if (this.db) {
      this.db.close()
      this.db = null
    }
  }
}

// Export singleton instance
export const databaseService = new DatabaseService()