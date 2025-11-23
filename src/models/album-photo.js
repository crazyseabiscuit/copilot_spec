/**
 * AlbumPhoto Junction Entity
 * Links photos to albums with metadata
 */

const VALID_ADDED_BY_TYPES = ['auto', 'manual']

export class AlbumPhoto {
  /**
   * Create a new AlbumPhoto junction entity
   * @param {Object} albumPhotoData - AlbumPhoto data
   * @param {string} albumPhotoData.albumId - Reference to album (required)
   * @param {string} albumPhotoData.photoId - Reference to photo (required)
   * @param {Date|string} [albumPhotoData.dateAdded] - When photo was added to album
   * @param {string} [albumPhotoData.addedBy] - "auto" or "manual" (default: "auto")
   */
  constructor(albumPhotoData) {
    this.validate(albumPhotoData)
    
    this.albumId = albumPhotoData.albumId
    this.photoId = albumPhotoData.photoId
    this.dateAdded = this.parseDate(albumPhotoData.dateAdded) || new Date()
    this.addedBy = albumPhotoData.addedBy || 'auto'
  }

  /**
   * Validate album photo data
   * @param {Object} albumPhotoData - AlbumPhoto data to validate
   */
  validate(albumPhotoData) {
    if (!albumPhotoData.albumId || typeof albumPhotoData.albumId !== 'string') {
      throw new Error('albumId is required and must be a string')
    }
    
    if (!albumPhotoData.photoId || typeof albumPhotoData.photoId !== 'string') {
      throw new Error('photoId is required and must be a string')
    }
    
    if (albumPhotoData.addedBy && !VALID_ADDED_BY_TYPES.includes(albumPhotoData.addedBy)) {
      throw new Error('addedBy must be either "auto" or "manual"')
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
   * Get composite key for this junction record
   * @returns {string} Composite key (albumId:photoId)
   */
  getCompositeKey() {
    return `${this.albumId}:${this.photoId}`
  }

  /**
   * Check if this junction was added automatically
   * @returns {boolean} True if added by auto-album creation
   */
  isAutoAdded() {
    return this.addedBy === 'auto'
  }

  /**
   * Check if this junction was added manually by user
   * @returns {boolean} True if added by user manually
   */
  isManuallyAdded() {
    return this.addedBy === 'manual'
  }

  /**
   * Update the added type
   * @param {string} addedBy - New added by value ("auto" or "manual")
   */
  updateAddedBy(addedBy) {
    if (!VALID_ADDED_BY_TYPES.includes(addedBy)) {
      throw new Error('addedBy must be either "auto" or "manual"')
    }
    this.addedBy = addedBy
  }

  /**
   * Serialize AlbumPhoto to plain object for database storage
   * @returns {Object} Plain object representation
   */
  toObject() {
    return {
      albumId: this.albumId,
      photoId: this.photoId,
      dateAdded: this.dateAdded,
      addedBy: this.addedBy
    }
  }

  /**
   * Create AlbumPhoto instance from plain object (e.g., from database)
   * @param {Object} albumPhotoObject - Plain object representation
   * @returns {AlbumPhoto} AlbumPhoto instance
   */
  static fromObject(albumPhotoObject) {
    return new AlbumPhoto(albumPhotoObject)
  }

  /**
   * Create multiple AlbumPhoto instances for batch operations
   * @param {string} albumId - Album ID
   * @param {string[]} photoIds - Array of photo IDs
   * @param {string} [addedBy='auto'] - How photos were added
   * @returns {AlbumPhoto[]} Array of AlbumPhoto instances
   */
  static createBatch(albumId, photoIds, addedBy = 'auto') {
    if (!VALID_ADDED_BY_TYPES.includes(addedBy)) {
      throw new Error('addedBy must be either "auto" or "manual"')
    }
    
    return photoIds.map(photoId => 
      new AlbumPhoto({
        albumId,
        photoId,
        addedBy
      })
    )
  }

  /**
   * Filter AlbumPhoto instances by added type
   * @param {AlbumPhoto[]} albumPhotos - Array of AlbumPhoto instances
   * @param {string} addedBy - Filter by "auto" or "manual"
   * @returns {AlbumPhoto[]} Filtered array
   */
  static filterByAddedType(albumPhotos, addedBy) {
    return albumPhotos.filter(ap => ap.addedBy === addedBy)
  }

  /**
   * Get unique photo IDs from array of AlbumPhoto instances
   * @param {AlbumPhoto[]} albumPhotos - Array of AlbumPhoto instances
   * @returns {string[]} Array of unique photo IDs
   */
  static getUniquePhotoIds(albumPhotos) {
    const photoIds = albumPhotos.map(ap => ap.photoId)
    return [...new Set(photoIds)]
  }

  /**
   * Get unique album IDs from array of AlbumPhoto instances
   * @param {AlbumPhoto[]} albumPhotos - Array of AlbumPhoto instances
   * @returns {string[]} Array of unique album IDs
   */
  static getUniqueAlbumIds(albumPhotos) {
    const albumIds = albumPhotos.map(ap => ap.albumId)
    return [...new Set(albumIds)]
  }

  /**
   * Group AlbumPhoto instances by album ID
   * @param {AlbumPhoto[]} albumPhotos - Array of AlbumPhoto instances
   * @returns {Map<string, AlbumPhoto[]>} Map with album ID as key and array of AlbumPhoto as value
   */
  static groupByAlbum(albumPhotos) {
    const grouped = new Map()
    
    for (const ap of albumPhotos) {
      if (!grouped.has(ap.albumId)) {
        grouped.set(ap.albumId, [])
      }
      grouped.get(ap.albumId).push(ap)
    }
    
    return grouped
  }

  /**
   * Group AlbumPhoto instances by photo ID
   * @param {AlbumPhoto[]} albumPhotos - Array of AlbumPhoto instances
   * @returns {Map<string, AlbumPhoto[]>} Map with photo ID as key and array of AlbumPhoto as value
   */
  static groupByPhoto(albumPhotos) {
    const grouped = new Map()
    
    for (const ap of albumPhotos) {
      if (!grouped.has(ap.photoId)) {
        grouped.set(ap.photoId, [])
      }
      grouped.get(ap.photoId).push(ap)
    }
    
    return grouped
  }
}

export default AlbumPhoto