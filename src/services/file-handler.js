/**
 * File handling service for photo processing
 * Handles file validation, metadata extraction, and thumbnail generation
 */
import exifr from 'exifr'
import { databaseService } from './database.js'
import { Photo } from '../models/photo.js'

export class FileService {
  constructor() {
    this.supportedMimeTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/gif',
      'image/bmp'
    ]
    this.maxFileSize = 100 * 1024 * 1024 // 100MB
  }

  /**
   * Process multiple files
   * @param {FileList} files - Array of files to process
   * @returns {Promise<Array>} Array of processed files
   */
  async processFiles(files) {
    const results = []
    const batchSize = 5 // Process files in batches to prevent blocking

    for (let i = 0; i < files.length; i += batchSize) {
      const batch = Array.from(files).slice(i, i + batchSize)
      const batchResults = await Promise.allSettled(
        batch.map(file => this.processFile(file))
      )

      results.push(...batchResults.map(result => 
        result.status === 'fulfilled' ? result.value : { error: result.reason }
      ))

      // Yield to main thread to prevent blocking
      if (i + batchSize < files.length) {
        await new Promise(resolve => setTimeout(resolve, 10))
      }
    }

    return results.filter(result => !result.error)
  }

  /**
   * Process a single file
   * @param {File} file - File to process
   * @returns {Promise<object>} Processed file data with Photo instance
   */
  async processFile(file) {
    // Validate file
    if (!await this.validateImageFile(file)) {
      throw new Error(`Invalid file: ${file.name}`)
    }

    // Check for duplicates
    const hash = await this.calculateFileHash(file)
    const existingPhoto = await databaseService.getByIndex('photos', 'by-hash', hash)
    if (existingPhoto) {
      // Return photo marked as duplicate instead of throwing
      return {
        photo: new Photo({
          ...existingPhoto,
          isDuplicate: true,
          originalPhotoId: existingPhoto.id
        }),
        thumbnail: null,
        success: true
      }
    }

    // Extract metadata
    const metadata = await this.extractMetadata(file)
    const dimensions = await this.getImageDimensions(file)
    const orientation = this.getImageOrientation(metadata)

    // Generate thumbnail
    const thumbnail = await this.generateThumbnail(file)

    // Create Photo instance
    const photo = new Photo({
      filename: file.name,
      filePath: URL.createObjectURL(file), // Local file reference
      fileSize: file.size,
      mimeType: file.type,
      dateTaken: this.formatDateFromMetadata(metadata),
      dateModified: new Date(file.lastModified),
      width: dimensions.width,
      height: dimensions.height,
      orientation,
      thumbnailPath: URL.createObjectURL(thumbnail),
      metadata,
      hash
    })

    return {
      photo,
      thumbnail,
      success: true
    }
  }

  /**
   * Validate an image file
   * @param {File} file - File to validate
   * @returns {Promise<boolean>} Whether the file is valid
   */
  async validateImageFile(file) {
    if (!file) return false

    // Check MIME type
    if (!this.supportedMimeTypes.includes(file.type)) {
      return false
    }

    // Check file size
    if (file.size > this.maxFileSize) {
      return false
    }

    // Check if file is actually an image
    try {
      const buffer = await file.arrayBuffer()
      const uint8Array = new Uint8Array(buffer)
      
      // Check common image file signatures
      const signatures = {
        'image/jpeg': [0xFF, 0xD8, 0xFF],
        'image/png': [0x89, 0x50, 0x4E, 0x47],
        'image/gif': [0x47, 0x49, 0x46, 0x38],
        'image/webp': [0x52, 0x49, 0x46, 0x46],
        'image/bmp': [0x42, 0x4D]
      }

      const fileSignature = Array.from(uint8Array.slice(0, 4))
      return Object.values(signatures).some(sig => 
        sig.every((byte, index) => byte === fileSignature[index])
      )
    } catch {
      return false
    }
  }

  /**
   * Extract metadata from a file using exifr
   * @param {File} file - File to extract metadata from
   * @returns {Promise<object>} Extracted metadata
   */
  async extractMetadata(file) {
    try {
      const metadata = await exifr.parse(file, {
        pick: ['DateTimeOriginal', 'CreateDate', 'ModifyDate', 'Make', 'Model', 
               'GPSLatitude', 'GPSLongitude', 'FNumber', 'ExposureTime', 'ISO', 
               'FocalLength', 'Flash', 'ImageWidth', 'ImageHeight', 'Orientation']
      })
      
      return {
        exif: metadata || {}
      }
    } catch (error) {
      console.warn(`Failed to extract metadata from ${file.name}:`, error)
      return { exif: {} }
    }
  }

  /**
   * Get image dimensions
   * @param {File} file - File to get dimensions from
   * @returns {Promise<object>} Dimensions {width, height}
   */
  async getImageDimensions(file) {
    return new Promise((resolve) => {
      const img = new Image()
      img.onload = () => {
        resolve({
          width: img.naturalWidth,
          height: img.naturalHeight
        })
        URL.revokeObjectURL(img.src)
      }
      img.onerror = () => {
        resolve({ width: 0, height: 0 })
        URL.revokeObjectURL(img.src)
      }
      img.src = URL.createObjectURL(file)
    })
  }

  /**
   * Get image orientation from metadata
   * @param {object} metadata - Extracted metadata
   * @returns {number} Orientation value (1-8)
   */
  getImageOrientation(metadata) {
    return metadata.exif?.Orientation || 1
  }

  /**
   * Format date from metadata
   * @param {object} metadata - Extracted metadata
   * @returns {Date|null} Formatted date or null
   */
  formatDateFromMetadata(metadata) {
    if (metadata.exif?.DateTimeOriginal) {
      return metadata.exif.DateTimeOriginal
    }
    
    if (metadata.exif?.CreateDate) {
      return metadata.exif.CreateDate
    }
    
    if (metadata.exif?.ModifyDate) {
      return metadata.exif.ModifyDate
    }

    return null
  }

  /**
   * Calculate file hash for duplicate detection
   * @param {File} file - File to hash
   * @returns {Promise<string>} SHA-256 hash
   */
  async calculateFileHash(file) {
    try {
      const buffer = await file.arrayBuffer()
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer)
      const hashArray = Array.from(new Uint8Array(hashBuffer))
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
    } catch (error) {
      console.error('Failed to calculate file hash:', error)
      // Fallback to filename + size + timestamp
      return `${file.name}-${file.size}-${file.lastModified}`
    }
  }

  /**
   * Generate thumbnail from image file
   * @param {File} file - Image file
   * @param {number} maxWidth - Maximum width (default: 300)
   * @param {number} maxHeight - Maximum height (default: 300)
   * @param {number} quality - JPEG quality (default: 0.8)
   * @returns {Promise<Blob>} Thumbnail blob
   */
  async generateThumbnail(file, maxWidth = 300, maxHeight = 300, quality = 0.8) {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      const img = new Image()

      img.onload = () => {
        // Calculate dimensions maintaining aspect ratio
        const { width, height } = this.calculateThumbnailDimensions(
          img.width, img.height, maxWidth, maxHeight
        )

        canvas.width = width
        canvas.height = height

        // Draw and compress
        ctx.drawImage(img, 0, 0, width, height)
        canvas.toBlob(resolve, 'image/jpeg', quality)
        
        URL.revokeObjectURL(img.src)
      }

      img.onerror = () => {
        // Create a simple placeholder thumbnail
        canvas.width = maxWidth
        canvas.height = maxHeight
        ctx.fillStyle = '#e0e0e0'
        ctx.fillRect(0, 0, maxWidth, maxHeight)
        ctx.fillStyle = '#999'
        ctx.font = '16px Arial'
        ctx.textAlign = 'center'
        ctx.fillText('No Preview', maxWidth / 2, maxHeight / 2)
        canvas.toBlob(resolve, 'image/jpeg', quality)
      }

      img.src = URL.createObjectURL(file)
    })
  }

  /**
   * Calculate thumbnail dimensions maintaining aspect ratio
   * @param {number} originalWidth - Original image width
   * @param {number} originalHeight - Original image height
   * @param {number} maxWidth - Maximum width
   * @param {number} maxHeight - Maximum height
   * @returns {object} Calculated dimensions
   */
  calculateThumbnailDimensions(originalWidth, originalHeight, maxWidth, maxHeight) {
    const aspectRatio = originalWidth / originalHeight

    if (originalWidth > originalHeight) {
      const width = Math.min(originalWidth, maxWidth)
      return { width, height: width / aspectRatio }
    } else {
      const height = Math.min(originalHeight, maxHeight)
      return { width: height * aspectRatio, height }
    }
  }

  /**
   * Read file as ArrayBuffer
   * @param {File} file - File to read
   * @returns {Promise<ArrayBuffer>} File content as ArrayBuffer
   */
  async readFileAsArrayBuffer(file) {
    return file.arrayBuffer()
  }

  /**
   * Read file as Data URL
   * @param {File} file - File to read
   * @returns {Promise<string>} File content as Data URL
   */
  async readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  }

  /**
   * Check if MIME type is supported
   * @param {string} mimeType - MIME type to check
   * @returns {boolean} Whether the MIME type is supported
   */
  isSupportedMimeType(mimeType) {
    return this.supportedMimeTypes.includes(mimeType)
  }

  /**
   * Check if file size is within limits
   * @param {File} file - File to check
   * @returns {boolean} Whether file size is valid
   */
  isValidFileSize(file) {
    return file.size <= this.maxFileSize
  }
}

// Export singleton instance
export const fileService = new FileService()