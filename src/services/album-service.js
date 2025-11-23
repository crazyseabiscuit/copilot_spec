/**
 * Album Service
 * Handles album creation, management, and auto-organization
 */

import { Album } from '../models/album.js'
import { AlbumPhoto } from '../models/album-photo.js'

export class AlbumService {
  constructor(databaseService) {
    this.db = databaseService
  }

  /**
   * Create albums from photos using date-based grouping
   * @param {Photo[]} photos - Array of photos to organize
   * @returns {Promise<Album[]>} Array of created albums
   */
  async createAlbumsFromPhotos(photos) {
    if (!photos || photos.length === 0) return []

    // Group photos by date
    const photoGroups = await this.groupPhotosByDate(photos)
    const albums = []

    for (const { date, photos: datePhotos } of photoGroups) {
      try {
        const album = await this.getOrCreateAlbumForDate(date)
        
        // Add photos to album
        for (const photo of datePhotos) {
          await this.addPhotoToAlbum(album.id, photo.id, 'auto')
        }

        // Update album photo count and cover photo
        album.photoCount = datePhotos.length
        if (!album.coverPhotoId && datePhotos.length > 0) {
          album.setCoverPhoto(datePhotos[0].id)
        }

        await this.db.update('albums', album.toObject())
        albums.push(album)
      } catch (error) {
        console.error(`Failed to create album for date ${date}:`, error)
      }
    }

    return albums
  }

  /**
   * Get or create album for a specific date
   * @param {Date} date - Date to create album for
   * @returns {Promise<Album>} Album instance
   */
  async getOrCreateAlbumForDate(date) {
    const dateStart = new Date(date)
    dateStart.setHours(0, 0, 0, 0) // Start of day
    
    const dateEnd = new Date(date)
    dateEnd.setHours(23, 59, 59, 999) // End of day

    // Check if album already exists for this date
    const existingAlbums = await this.db.getAllByIndex(
      'albums', 
      'by-dateRange', 
      [dateStart, dateEnd]
    )

    if (existingAlbums.length > 0) {
      return Album.fromObject(existingAlbums[0])
    }

    // Create new album
    const albumData = {
      name: this.formatAlbumName(date),
      dateStart,
      dateEnd,
      createdBy: 'auto'
    }

    const album = new Album(albumData)
    const albumId = await this.db.add('albums', album.toObject())
    album.id = albumId

    return album
  }

  /**
   * Group photos by date taken
   * @param {Photo[]} photos - Array of photos to group
   * @returns {Promise<Array>} Array of photo groups by date
   */
  async groupPhotosByDate(photos) {
    const groups = new Map()

    for (const photo of photos) {
      // Use date taken, fallback to date added
      const groupDate = photo.dateTaken || photo.dateAdded
      const dateKey = this.getDateKey(groupDate)

      if (!groups.has(dateKey)) {
        groups.set(dateKey, {
          date: groupDate,
          photos: []
        })
      }

      groups.get(dateKey).photos.push(photo)
    }

    return Array.from(groups.values()).sort((a, b) => b.date - a.date)
  }

  /**
   * Get date key for grouping (YYYY-MM-DD format)
   * @param {Date} date - Date to format
   * @returns {string} Date key
   */
  getDateKey(date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  /**
   * Format album name from date
   * @param {Date} date - Date to format
   * @returns {string} Formatted album name
   */
  formatAlbumName(date) {
    const options = { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    }
    return date.toLocaleDateString('en-US', options)
  }

  /**
   * Add a photo to an album
   * @param {string} albumId - Album ID
   * @param {string} photoId - Photo ID
   * @param {'auto'|'manual'} addedBy - How the photo was added
   * @returns {Promise<void>}
   */
  async addPhotoToAlbum(albumId, photoId, addedBy = 'auto') {
    // Check if photo already exists in album
    const existing = await this.db.getAllByIndex('albumPhotos', 'by-album', albumId)
    const alreadyExists = existing.some(ap => ap.photoId === photoId)
    
    if (!alreadyExists) {
      const albumPhoto = new AlbumPhoto({
        albumId,
        photoId,
        addedBy
      })

      await this.db.add('albumPhotos', albumPhoto.toObject())

      // Update album photo count
      const album = await this.db.get('albums', albumId)
      if (album) {
        album.photoCount = (album.photoCount || 0) + 1
        album.dateModified = new Date()
        
        // Set cover photo if not set
        if (!album.coverPhotoId) {
          album.coverPhotoId = photoId
        }
        
        await this.db.update('albums', album)
      }
    }
  }

  /**
   * Remove a photo from an album
   * @param {string} albumId - Album ID
   * @param {string} photoId - Photo ID
   * @returns {Promise<void>}
   */
  async removePhotoFromAlbum(albumId, photoId) {
    const albumPhotos = await this.db.getAllByIndex('albumPhotos', 'by-album', albumId)
    const toDelete = albumPhotos.find(ap => ap.photoId === photoId)
    
    if (toDelete) {
      // Remove from junction table
      const compositeKey = `${albumId}:${photoId}`
      await this.db.delete('albumPhotos', compositeKey)

      // Update album photo count and handle cover photo
      const album = await this.db.get('albums', albumId)
      if (album) {
        album.photoCount = Math.max(0, (album.photoCount || 0) - 1)
        album.dateModified = new Date()

        // Update cover photo if it was the removed photo
        if (album.coverPhotoId === photoId) {
          // Get remaining photos in album
          const remainingPhotos = await this.db.getAllByIndex('albumPhotos', 'by-album', albumId)
          album.coverPhotoId = remainingPhotos.length > 0 ? remainingPhotos[0].photoId : null
        }
        
        await this.db.update('albums', album)
      }
    }
  }

  /**
   * Get all albums
   * @returns {Promise<Album[]>} Array of albums
   */
  async getAllAlbums() {
    const albumsData = await this.db.getAll('albums')
    return albumsData.map(albumData => Album.fromObject(albumData))
  }

  /**
   * Get album by ID
   * @param {string} albumId - Album ID
   * @returns {Promise<Album|null>} Album instance or null
   */
  async getAlbum(albumId) {
    const albumData = await this.db.get('albums', albumId)
    return albumData ? Album.fromObject(albumData) : null
  }

  /**
   * Get photos for an album
   * @param {string} albumId - Album ID
   * @returns {Promise<Photo[]>} Array of photos in the album
   */
  async getAlbumPhotos(albumId) {
    const albumPhotos = await this.db.getAllByIndex('albumPhotos', 'by-album', albumId)
    
    // Sort by date added (newest first)
    albumPhotos.sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded))
    
    const photoIds = albumPhotos.map(ap => ap.photoId)
    const photos = []
    
    for (const photoId of photoIds) {
      const photoData = await this.db.get('photos', photoId)
      if (photoData) {
        photos.push(photoData)
      }
    }
    
    return photos
  }

  /**
   * Update album
   * @param {string} albumId - Album ID
   * @param {Object} updates - Fields to update
   * @returns {Promise<void>}
   */
  async updateAlbum(albumId, updates) {
    const album = await this.getAlbum(albumId)
    if (!album) {
      throw new Error('Album not found')
    }

    album.update(updates)
    await this.db.update('albums', album.toObject())
  }

  /**
   * Delete album
   * @param {string} albumId - Album ID
   * @returns {Promise<void>}
   */
  async deleteAlbum(albumId) {
    // Remove all photo associations
    const albumPhotos = await this.db.getAllByIndex('albumPhotos', 'by-album', albumId)
    
    for (const albumPhoto of albumPhotos) {
      const compositeKey = `${albumPhoto.albumId}:${albumPhoto.photoId}`
      await this.db.delete('albumPhotos', compositeKey)
    }

    // Delete album
    await this.db.delete('albums', albumId)
  }

  /**
   * Create manual album
   * @param {Object} albumData - Album data
   * @param {string} albumData.name - Album name
   * @param {string} [albumData.description] - Album description
   * @param {string[]} albumData.photoIds - Array of photo IDs to include
   * @returns {Promise<Album>} Created album
   */
  async createManualAlbum(albumData) {
    const album = new Album({
      name: albumData.name,
      description: albumData.description,
      dateStart: new Date(), // Today
      dateEnd: new Date(),   // Today
      createdBy: 'user'
    })

    const albumId = await this.db.add('albums', album.toObject())
    album.id = albumId

    // Add photos to album
    if (albumData.photoIds && albumData.photoIds.length > 0) {
      for (const photoId of albumData.photoIds) {
        await this.addPhotoToAlbum(albumId, photoId, 'manual')
      }
    }

    return album
  }

  /**
   * Get albums that contain a specific photo
   * @param {string} photoId - Photo ID
   * @returns {Promise<Album[]>} Array of albums containing the photo
   */
  async getPhotoAlbums(photoId) {
    const albumPhotos = await this.db.getAllByIndex('albumPhotos', 'by-photo', photoId)
    const albumIds = albumPhotos.map(ap => ap.albumId)
    const albums = []

    for (const albumId of albumIds) {
      const album = await this.getAlbum(albumId)
      if (album) {
        albums.push(album)
      }
    }

    return albums
  }

  /**
   * Auto-generate album covers for all albums
   * @returns {Promise<void>}
   */
  async autoGenerateAlbumCovers() {
    const albums = await this.getAllAlbums()
    
    for (const album of albums) {
      if (!album.coverPhotoId && album.photoCount > 0) {
        const photos = await this.getAlbumPhotos(album.id)
        if (photos.length > 0) {
          await this.setAlbumCover(album.id, photos[0].id)
        }
      }
    }
  }

  /**
   * Set album cover photo
   * @param {string} albumId - Album ID
   * @param {string} photoId - Photo ID to use as cover
   * @returns {Promise<void>}
   */
  async setAlbumCover(albumId, photoId) {
    const album = await this.getAlbum(albumId)
    if (!album) {
      throw new Error('Album not found')
    }

    // Verify photo is in album
    const albumPhotos = await this.db.getAllByIndex('albumPhotos', 'by-album', albumId)
    const photoInAlbum = albumPhotos.some(ap => ap.photoId === photoId)
    
    if (!photoInAlbum) {
      throw new Error('Photo is not in album')
    }

    album.setCoverPhoto(photoId)
    await this.db.update('albums', album.toObject())
  }

  /**
   * Update album order
   * @param {string[]} albumIds - Array of album IDs in new order
   * @returns {Promise<void>}
   */
  async updateAlbumOrder(albumIds) {
    for (let i = 0; i < albumIds.length; i++) {
      await this.updateAlbum(albumIds[i], { sortOrder: i })
    }
  }
}

export default AlbumService