/**
 * Unit tests for Photo model
 * Following TDD approach - tests written before implementation
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { Photo } from '../../src/models/photo.js'

describe('Photo Model', () => {
  describe('Photo Creation', () => {
    it('should create a photo with required fields', () => {
      const photoData = {
        filename: 'test.jpg',
        filePath: '/path/to/test.jpg',
        thumbnailPath: '/path/to/thumb_test.jpg',
        fileSize: 1024000,
        width: 1920,
        height: 1080,
        mimeType: 'image/jpeg'
      }

      // This test will fail until Photo model is implemented
      const photo = new Photo(photoData)

      expect(photo.id).toBeDefined()
      expect(photo.filename).toBe('test.jpg')
      expect(photo.filePath).toBe('/path/to/test.jpg')
      expect(photo.thumbnailPath).toBe('/path/to/thumb_test.jpg')
      expect(photo.fileSize).toBe(1024000)
      expect(photo.width).toBe(1920)
      expect(photo.height).toBe(1080)
      expect(photo.mimeType).toBe('image/jpeg')
      expect(photo.dateAdded).toBeInstanceOf(Date)
    })

    it('should generate unique ID for each photo', () => {
      const photoData1 = { filename: 'test1.jpg', filePath: '/path/test1.jpg' }
      const photoData2 = { filename: 'test2.jpg', filePath: '/path/test2.jpg' }

      const photo1 = new Photo(photoData1)
      const photo2 = new Photo(photoData2)

      expect(photo1.id).not.toBe(photo2.id)
    })

    it('should set default values when optional fields missing', () => {
      const photoData = {
        filename: 'test.jpg',
        filePath: '/path/to/test.jpg'
      }

      const photo = new Photo(photoData)

      expect(photo.metadata).toEqual({})
      expect(photo.dateTaken).toBeNull()
      expect(photo.thumbnailPath).toBeNull()
    })
  })

  describe('Photo Validation', () => {
    it('should validate required filename field', () => {
      const photoData = { filePath: '/path/to/test.jpg' }

      expect(() => new Photo(photoData)).toThrow('filename is required')
    })

    it('should validate required filePath field', () => {
      const photoData = { filename: 'test.jpg' }

      expect(() => new Photo(photoData)).toThrow('filePath is required')
    })

    it('should validate file size is positive number', () => {
      const photoData = {
        filename: 'test.jpg',
        filePath: '/path/to/test.jpg',
        fileSize: -100
      }

      expect(() => new Photo(photoData)).toThrow('fileSize must be positive')
    })

    it('should validate supported MIME types', () => {
      const photoData = {
        filename: 'test.txt',
        filePath: '/path/to/test.txt',
        mimeType: 'text/plain'
      }

      expect(() => new Photo(photoData)).toThrow('Unsupported MIME type')
    })
  })

  describe('Photo Metadata', () => {
    it('should accept EXIF metadata', () => {
      const photoData = {
        filename: 'test.jpg',
        filePath: '/path/to/test.jpg',
        metadata: {
          exif: {
            DateTimeOriginal: new Date('2023-01-01T12:00:00'),
            Make: 'Canon',
            Model: 'EOS R5',
            ISO: 400
          }
        }
      }

      const photo = new Photo(photoData)

      expect(photo.metadata.exif.DateTimeOriginal).toEqual(new Date('2023-01-01T12:00:00'))
      expect(photo.metadata.exif.Make).toBe('Canon')
      expect(photo.metadata.exif.Model).toBe('EOS R5')
      expect(photo.metadata.exif.ISO).toBe(400)
    })

    it('should extract date taken from EXIF metadata', () => {
      const photoData = {
        filename: 'test.jpg',
        filePath: '/path/to/test.jpg',
        metadata: {
          exif: {
            DateTimeOriginal: new Date('2023-01-01T12:00:00')
          }
        }
      }

      const photo = new Photo(photoData)

      expect(photo.dateTaken).toEqual(new Date('2023-01-01T12:00:00'))
    })
  })

  describe('Photo Serialization', () => {
    it('should serialize to plain object for database storage', () => {
      const photoData = {
        filename: 'test.jpg',
        filePath: '/path/to/test.jpg',
        metadata: { test: 'data' }
      }

      const photo = new Photo(photoData)
      const serialized = photo.toObject()

      expect(serialized).toEqual({
        id: photo.id,
        filename: 'test.jpg',
        filePath: '/path/to/test.jpg',
        thumbnailPath: null,
        fileSize: null,
        width: null,
        height: null,
        orientation: 1,
        mimeType: null,
        dateAdded: photo.dateAdded,
        dateModified: photo.dateModified,
        dateTaken: null,
        metadata: { test: 'data' },
        hash: null
      })
    })

    it('should create photo from plain object', () => {
      const photoObject = {
        id: 'test-id',
        filename: 'test.jpg',
        filePath: '/path/to/test.jpg',
        dateAdded: new Date().toISOString(),
        metadata: { test: 'data' }
      }

      const photo = Photo.fromObject(photoObject)

      expect(photo.id).toBe('test-id')
      expect(photo.filename).toBe('test.jpg')
      expect(photo.metadata).toEqual({ test: 'data' })
    })
  })

  describe('Photo Calculations', () => {
    it('should calculate aspect ratio', () => {
      const photoData = {
        filename: 'test.jpg',
        filePath: '/path/to/test.jpg',
        width: 1920,
        height: 1080
      }

      const photo = new Photo(photoData)

      expect(photo.getAspectRatio()).toBeCloseTo(1.78, 2)
    })

    it('should calculate megapixels', () => {
      const photoData = {
        filename: 'test.jpg',
        filePath: '/path/to/test.jpg',
        width: 1920,
        height: 1080
      }

      const photo = new Photo(photoData)

      expect(photo.getMegapixels()).toBeCloseTo(2.07, 2)
    })

    it('should format file size for display', () => {
      const photoData = {
        filename: 'test.jpg',
        filePath: '/path/to/test.jpg',
        fileSize: 2048576 // 2MB
      }

      const photo = new Photo(photoData)

      expect(photo.getFormattedFileSize()).toBe('2.0 MB')
    })
  })
})