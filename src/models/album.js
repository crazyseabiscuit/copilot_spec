/**
 * Album Entity Model
 * Represents a collection of photos grouped by date range
 */

const VALID_CREATED_BY_TYPES = ['user', 'auto']

export class Album {
  /**
   * Create a new Album instance
   * @param {Object} albumData - Album data
   * @param {string} albumData.name - Album display name (required)
   * @param {Date|string} albumData.dateStart - Start date of album range (required)
   * @param {Date|string} albumData.dateEnd - End date of album range (required)
   * @param {string} [albumData.description] - User-provided description
   * @param {string} [albumData.coverPhotoId] - Reference to cover photo
   * @param {number} [albumData.sortOrder] - Custom sort order for manual arrangement
   * @param {string} [albumData.createdBy] - "user" or "auto" (default: "user")
   * @param {number} [albumData.photoCount] - Number of photos in album (default: 0)
   */
  constructor(albumData) {
    this.validate(albumData)
    
    this.id = albumData.id || this.generateId()
    this.name = albumData.name
    this.description = albumData.description || ''
    this.dateStart = this.parseDate(albumData.dateStart)
    this.dateEnd = this.parseDate(albumData.dateEnd)
    this.coverPhotoId = albumData.coverPhotoId || null
    this.photoCount = albumData.photoCount || 0
    this.createdBy = albumData.createdBy || 'user'
    this.sortOrder = albumData.sortOrder || 0
    
    // Internal photo tracking (for hasPhoto, addPhoto, removePhoto methods)
    this._photoIds = new Set()
    
    // Timestamps
    const now = new Date()
    this.dateCreated = this.parseDate(albumData.dateCreated) || now
    this.dateModified = this.parseDate(albumData.dateModified) || now
  }

  /**
   * Validate album data
   * @param {Object} albumData - Album data to validate
   */
  validate(albumData) {
    if (typeof albumData.name !== 'string') {
      throw new Error('name is required')
    }
    
    if (albumData.name.trim() === '') {
      throw new Error('name cannot be empty')
    }
    
    if (!albumData.dateStart) {
      throw new Error('dateStart is required')
    }
    
    if (!albumData.dateEnd) {
      throw new Error('dateEnd is required')
    }
    
    if (albumData.createdBy && !VALID_CREATED_BY_TYPES.includes(albumData.createdBy)) {
      throw new Error('createdBy must be either "user" or "auto"')
    }
    
    // Validate date range
    const startDate = this.parseDate(albumData.dateStart)
    const endDate = this.parseDate(albumData.dateEnd)
    
    if (startDate && endDate && startDate > endDate) {
      throw new Error('dateEnd must be after or equal to dateStart')
    }
  }

  /**
   * Parse date value, handling both Date objects and ISO strings
   * @param {Date|string|undefined} dateValue - Date value to parse
   * @returns {Date|null} Parsed date or null
   */
  parseDate(dateValue) {
    if (!dateValue) return null
    if (dateValue instanceof Date) return dateValue
    if (typeof dateValue === 'string') {
      const parsed = new Date(dateValue)
      return isNaN(parsed.getTime()) ? null : parsed
    }
    return null
  }

  /**
   * Generate unique ID for album
   * @returns {string} UUID
   */
  generateId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID()
    }
    // Fallback for older browsers
    return 'album-' + Math.random().toString(36).substr(2, 9) + '-' + Date.now()
  }

  /**
   * Add a photo to the album
   * @param {string} photoId - ID of photo to add
   */
  addPhoto(photoId) {
    if (!this._photoIds.has(photoId)) {
      this._photoIds.add(photoId)
      this.photoCount = this._photoIds.size
      this.dateModified = new Date()
    }
  }

  /**
   * Remove a photo from the album
   * @param {string} photoId - ID of photo to remove
   */
  removePhoto(photoId) {
    if (this._photoIds.has(photoId)) {
      this._photoIds.delete(photoId)
      this.photoCount = this._photoIds.size
      this.dateModified = new Date()
    }
  }

  /**
   * Check if album contains a specific photo
   * @param {string} photoId - ID of photo to check
   * @returns {boolean} True if photo is in album
   */
  hasPhoto(photoId) {
    return this._photoIds.has(photoId)
  }

  /**
   * Get all photo IDs in the album
   * @returns {string[]} Array of photo IDs
   */
  getPhotoIds() {
    return Array.from(this._photoIds)
  }

  /**
   * Format date range for display
   * @returns {string} Formatted date range
   */
  getFormattedDateRange() {
    if (!this.dateStart || !this.dateEnd) return ''
    
    const options = { year: 'numeric', month: 'long', day: 'numeric' }
    
    if (this.dateStart.getTime() === this.dateEnd.getTime()) {
      // Single day album
      return this.dateStart.toLocaleDateString('en-US', options)
    } else {
      // Multi-day album
      const startFormatted = this.dateStart.toLocaleDateString('en-US', options)
      const endFormatted = this.dateEnd.toLocaleDateString('en-US', options)
      return `${startFormatted} - ${endFormatted}`
    }
  }

  /**
   * Update album properties and track modification time
   * @param {Object} updates - Properties to update
   */
  update(updates) {
    // Validate updated data
    const updatedData = { ...this, ...updates }
    this.validate(updatedData)
    
    // Apply updates
    Object.assign(this, updates)
    this.dateModified = new Date()
  }

  /**
   * Set cover photo for album
   * @param {string} photoId - ID of photo to use as cover
   */
  setCoverPhoto(photoId) {
    if (this.hasPhoto(photoId) || !photoId) {
      this.coverPhotoId = photoId || null
      this.dateModified = new Date()
    } else {
      throw new Error('Cannot set cover photo: photo does not belong to album')
    }
  }

  /**
   * Check if album is empty
   * @returns {boolean} True if album has no photos
   */
  isEmpty() {
    return this.photoCount === 0
  }

  /**
   * Check if album is a single-day album
   * @returns {boolean} True if album covers only one day
   */
  isSingleDay() {
    if (!this.dateStart || !this.dateEnd) return false
    return this.dateStart.getTime() === this.dateEnd.getTime()
  }

  /**
   * Get duration of album in days
   * @returns {number} Number of days in album range
   */
  getDurationInDays() {
    if (!this.dateStart || !this.dateEnd) return 0
    const diffTime = Math.abs(this.dateEnd - this.dateStart)
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
  }

  /**
   * Serialize album to plain object for database storage
   * @returns {Object} Plain object representation
   */
  toObject() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      dateStart: this.dateStart,
      dateEnd: this.dateEnd,
      coverPhotoId: this.coverPhotoId,
      photoCount: this.photoCount,
      createdBy: this.createdBy,
      dateCreated: this.dateCreated,
      dateModified: this.dateModified,
      sortOrder: this.sortOrder
    }
  }

  /**
   * Create Album instance from plain object (e.g., from database)
   * @param {Object} albumObject - Plain object representation
   * @returns {Album} Album instance
   */
  static fromObject(albumObject) {
    const album = new Album(albumObject)
    
    // Reset photo count to match provided value (from database)
    album.photoCount = albumObject.photoCount || 0
    
    return album
  }

  /**
   * Clone album with new ID
   * @param {string} [newName] - Optional new name for cloned album
   * @returns {Album} New album instance with different ID
   */
  clone(newName) {
    const clonedData = this.toObject()
    delete clonedData.id
    delete clonedData.dateCreated
    delete clonedData.dateModified
    
    if (newName) {
      clonedData.name = newName
    }
    
    return new Album(clonedData)
  }

  /**
   * Check if album was created automatically
   * @returns {boolean} True if album is auto-created
   */
  isAutoCreated() {
    return this.createdBy === 'auto'
  }

  /**
   * Check if album was created manually by user
   * @returns {boolean} True if album is user-created
   */
  isUserCreated() {
    return this.createdBy === 'user'
  }

  /**
   * Check if album date range includes a specific date
   * @param {Date} date - Date to check
   * @returns {boolean} True if date is within album range
   */
  containsDate(date) {
    if (!date || !this.dateStart || !this.dateEnd) return false
    
    const checkDate = date instanceof Date ? date : new Date(date)
    if (isNaN(checkDate.getTime())) return false
    
    return checkDate >= this.dateStart && checkDate <= this.dateEnd
  }
}

export default Album