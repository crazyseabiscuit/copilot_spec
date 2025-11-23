/**
 * Photo Entity Model
 * Represents an individual image file with associated metadata
 */

const SUPPORTED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg', 
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp'
]

export class Photo {
  /**
   * Create a new Photo instance
   * @param {Object} photoData - Photo data
   * @param {string} photoData.filename - Original filename (required)
   * @param {string} photoData.filePath - Local file path reference (required)
   * @param {string} [photoData.thumbnailPath] - Reference to generated thumbnail
   * @param {number} [photoData.fileSize] - File size in bytes (must be positive)
   * @param {number} [photoData.width] - Image width in pixels
   * @param {number} [photoData.height] - Image height in pixels
   * @param {string} [photoData.mimeType] - Image MIME type
   * @param {Date|string} [photoData.dateTaken] - When photo was captured
   * @param {Object} [photoData.metadata] - Complete EXIF/IPTC metadata
   * @param {string} [photoData.hash] - SHA-256 hash for duplicate detection
   */
  constructor(photoData) {
    this.validate(photoData)
    
    this.id = photoData.id || this.generateId()
    this.filename = photoData.filename
    this.filePath = photoData.filePath
    this.fileSize = photoData.fileSize || null
    this.width = photoData.width || null
    this.height = photoData.height || null
    this.orientation = photoData.orientation || 1
    this.mimeType = photoData.mimeType || null
    this.thumbnailPath = photoData.thumbnailPath || null
    this.metadata = photoData.metadata || {}
    this.hash = photoData.hash || null
    
    // Date handling
    this.dateTaken = this.parseDate(photoData.dateTaken)
    this.dateAdded = this.parseDate(photoData.dateAdded) || new Date()
    this.dateModified = this.parseDate(photoData.dateModified) || new Date()
  }

  /**
   * Validate photo data
   * @param {Object} photoData - Photo data to validate
   */
  validate(photoData) {
    if (!photoData.filename || typeof photoData.filename !== 'string') {
      throw new Error('filename is required and must be a string')
    }
    
    if (!photoData.filePath || typeof photoData.filePath !== 'string') {
      throw new Error('filePath is required and must be a string')
    }
    
    if (photoData.fileSize !== undefined && (typeof photoData.fileSize !== 'number' || photoData.fileSize <= 0)) {
      throw new Error('fileSize must be positive')
    }
    
    if (photoData.mimeType && !SUPPORTED_MIME_TYPES.includes(photoData.mimeType)) {
      throw new Error('Unsupported MIME type')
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
   * Generate unique ID for photo
   * @returns {string} UUID
   */
  generateId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID()
    }
    // Fallback for older browsers
    return 'photo-' + Math.random().toString(36).substr(2, 9) + '-' + Date.now()
  }

  /**
   * Extract date taken from EXIF metadata
   * @returns {Date|null} Date taken from metadata or null
   */
  get dateTaken() {
    return this._dateTaken || this.extractDateFromMetadata()
  }

  /**
   * Set date taken
   * @param {Date|string|null} value - Date taken value
   */
  set dateTaken(value) {
    this._dateTaken = this.parseDate(value)
  }

  /**
   * Extract date from EXIF metadata in priority order
   * @returns {Date|null} Best available date from metadata
   */
  extractDateFromMetadata() {
    if (!this.metadata || !this.metadata.exif) return null
    
    const exif = this.metadata.exif
    
    // Priority order for date extraction
    const dateFields = [
      'DateTimeOriginal',
      'CreateDate', 
      'ModifyDate'
    ]
    
    for (const field of dateFields) {
      if (exif[field]) {
        const parsed = this.parseDate(exif[field])
        if (parsed) return parsed
      }
    }
    
    return null
  }

  /**
   * Calculate aspect ratio
   * @returns {number|null} Aspect ratio (width/height) or null if dimensions missing
   */
  getAspectRatio() {
    if (!this.width || !this.height || this.height === 0) return null
    return this.width / this.height
  }

  /**
   * Calculate megapixels
   * @returns {number|null} Megapixels or null if dimensions missing
   */
  getMegapixels() {
    if (!this.width || !this.height) return null
    return (this.width * this.height) / 1000000
  }

  /**
   * Format file size for display
   * @returns {string} Formatted file size (e.g., "2.0 MB")
   */
  getFormattedFileSize() {
    if (!this.fileSize) return 'Unknown'
    
    const units = ['B', 'KB', 'MB', 'GB']
    let size = this.fileSize
    let unitIndex = 0
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024
      unitIndex++
    }
    
    return `${size.toFixed(1)} ${units[unitIndex]}`
  }

  /**
   * Serialize photo to plain object for database storage
   * @returns {Object} Plain object representation
   */
  toObject() {
    return {
      id: this.id,
      filename: this.filename,
      filePath: this.filePath,
      thumbnailPath: this.thumbnailPath,
      fileSize: this.fileSize,
      width: this.width,
      height: this.height,
      orientation: this.orientation,
      mimeType: this.mimeType,
      dateTaken: this.dateTaken,
      dateAdded: this.dateAdded,
      dateModified: this.dateModified,
      metadata: this.metadata,
      hash: this.hash
    }
  }

  /**
   * Create Photo instance from plain object (e.g., from database)
   * @param {Object} photoObject - Plain object representation
   * @returns {Photo} Photo instance
   */
  static fromObject(photoObject) {
    return new Photo(photoObject)
  }

  /**
   * Update photo with new data
   * @param {Object} updates - Fields to update
   */
  update(updates) {
    Object.assign(this, updates)
    this.dateModified = new Date()
  }

  /**
   * Check if photo has GPS coordinates
   * @returns {boolean} True if GPS data is available
   */
  hasGpsData() {
    return !!(this.metadata?.exif?.GPSLatitude && this.metadata?.exif?.GPSLongitude)
  }

  /**
   * Get GPS coordinates
   * @returns {Object|null} GPS coordinates {latitude, longitude} or null
   */
  getGpsCoordinates() {
    if (!this.hasGpsData()) return null
    
    return {
      latitude: this.metadata.exif.GPSLatitude,
      longitude: this.metadata.exif.GPSLongitude
    }
  }

  /**
   * Check if photo is portrait orientation
   * @returns {boolean} True if photo height > width
   */
  isPortrait() {
    return !!(this.height && this.width && this.height > this.width)
  }

  /**
   * Check if photo is landscape orientation  
   * @returns {boolean} True if photo width > height
   */
  isLandscape() {
    return !!(this.height && this.width && this.width > this.height)
  }

  /**
   * Check if photo is square
   * @returns {boolean} True if photo width equals height
   */
  isSquare() {
    return !!(this.height && this.width && this.width === this.height)
  }
}

export default Photo