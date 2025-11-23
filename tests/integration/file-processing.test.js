/**
 * Integration tests for file processing
 * Tests the interaction between FileService and photo processing workflow
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { fileService } from '../../src/services/file-handler.js'
import { databaseService } from '../../src/services/database.js'

describe('File Processing Integration Tests', () => {
  beforeEach(async () => {
    await databaseService.init()
  })

  afterEach(async () => {
    if (databaseService.db) {
      await databaseService.db.close()
      await indexedDB.deleteDatabase('PhotoAlbumDB')
    }
  })

  describe('File Validation', () => {
    it('should validate supported image formats', () => {
      const supportedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
      
      supportedTypes.forEach(type => {
        expect(fileService.isSupportedMimeType(type)).toBe(true)
      })
    })

    it('should reject unsupported file formats', () => {
      const unsupportedTypes = ['text/plain', 'application/pdf', 'video/mp4', 'audio/mp3']
      
      unsupportedTypes.forEach(type => {
        expect(fileService.isSupportedMimeType(type)).toBe(false)
      })
    })

    it('should validate file size within limits', () => {
      // Mock File object with size under limit
      const smallFile = new File(['test'], 'small.jpg', { 
        type: 'image/jpeg', 
        size: 1024 * 1024 // 1MB 
      })
      
      expect(fileService.isValidFileSize(smallFile)).toBe(true)
    })

    it('should reject files exceeding size limit', () => {
      // Mock File object with size over limit
      const largeFile = new File(['x'.repeat(200 * 1024 * 1024)], 'large.jpg', { 
        type: 'image/jpeg', 
        size: 200 * 1024 * 1024 // 200MB 
      })
      
      expect(fileService.isValidFileSize(largeFile)).toBe(false)
    })
  })

  describe('Image Metadata Extraction', () => {
    it('should extract EXIF metadata from JPEG files', async () => {
      // Mock JPEG file with EXIF data
      const mockFile = new File(['mock-jpeg-data'], 'test.jpg', { 
        type: 'image/jpeg' 
      })

      // Mock exifr library
      const mockExifData = {
        DateTimeOriginal: new Date('2023-01-01T12:00:00'),
        Make: 'Canon',
        Model: 'EOS R5',
        ISO: 400,
        FNumber: 2.8,
        ExposureTime: 0.125
      }

      vi.mock('exifr', () => ({
        default: vi.fn().mockResolvedValue(mockExifData)
      }))

      const metadata = await fileService.extractMetadata(mockFile)

      expect(metadata.exif).toEqual(mockExifData)
      expect(metadata.fileSize).toBe(mockFile.size)
      expect(metadata.lastModified).toBe(mockFile.lastModified)
    })

    it('should handle files without EXIF data', async () => {
      const mockFile = new File(['mock-data'], 'test.png', { 
        type: 'image/png' 
      })

      // Mock exifr to return undefined for PNG
      vi.mock('exifr', () => ({
        default: vi.fn().mockResolvedValue(undefined)
      }))

      const metadata = await fileService.extractMetadata(mockFile)

      expect(metadata.exif).toBeUndefined()
      expect(metadata.fileSize).toBe(mockFile.size)
    })

    it('should handle metadata extraction errors gracefully', async () => {
      const mockFile = new File(['mock-data'], 'corrupt.jpg', { 
        type: 'image/jpeg' 
      })

      // Mock exifr to throw error
      vi.mock('exifr', () => ({
        default: vi.fn().mockRejectedValue(new Error('Invalid image data'))
      }))

      const metadata = await fileService.extractMetadata(mockFile)

      expect(metadata.exif).toBeUndefined()
      expect(metadata.fileSize).toBe(mockFile.size)
    })
  })

  describe('Thumbnail Generation', () => {
    it('should generate thumbnail for JPEG image', async () => {
      const mockFile = new File(['mock-image-data'], 'test.jpg', { 
        type: 'image/jpeg' 
      })

      // Mock canvas and image creation
      const mockCanvas = {
        width: 0,
        height: 0,
        getContext: vi.fn().mockReturnValue({
          drawImage: vi.fn(),
          getImageData: vi.fn().mockReturnValue({
            data: new Uint8ClampedArray(4)
          })
        }),
        toBlob: vi.fn().mockImplementation((callback) => {
          callback(new Blob(['thumbnail-data'], { type: 'image/jpeg' }))
        })
      }

      // Mock document.createElement for canvas
      global.document = {
        createElement: vi.fn().mockReturnValue(mockCanvas)
      }

      global.URL = {
        createObjectURL: vi.fn().mockReturnValue('blob:mock-url'),
        revokeObjectURL: vi.fn()
      }

      global.Image = class MockImage {
        constructor() {
          setTimeout(() => {
            this.width = 1920
            this.height = 1080
            this.onload?.()
          }, 0)
        }
      }

      const thumbnail = await fileService.generateThumbnail(mockFile)

      expect(thumbnail).toBeInstanceOf(Blob)
      expect(mockCanvas.toBlob).toHaveBeenCalled()
    })

    it('should handle thumbnail generation errors', async () => {
      const mockFile = new File(['invalid-data'], 'corrupt.jpg', { 
        type: 'image/jpeg' 
      })

      // Mock image that fails to load
      global.Image = class MockImage {
        constructor() {
          setTimeout(() => {
            this.onerror?.(new Error('Failed to load image'))
          }, 0)
        }
      }

      await expect(fileService.generateThumbnail(mockFile)).rejects.toThrow()
    })
  })

  describe('File Processing Workflow', () => {
    it('should process a single image file completely', async () => {
      const mockFile = new File(['mock-image-data'], 'vacation.jpg', { 
        type: 'image/jpeg',
        size: 2048576,
        lastModified: Date.now()
      })

      // Mock all external dependencies
      const mockExifData = {
        DateTimeOriginal: new Date('2023-01-01T12:00:00'),
        Make: 'Canon',
        Model: 'EOS R5'
      }

      const mockThumbnail = new Blob(['thumbnail-data'], { type: 'image/jpeg' })

      vi.mock('exifr', () => ({
        default: vi.fn().mockResolvedValue(mockExifData)
      }))

      const mockCanvas = {
        getContext: vi.fn().mockReturnValue({
          drawImage: vi.fn(),
          getImageData: vi.fn().mockReturnValue({
            data: new Uint8ClampedArray(4)
          })
        }),
        toBlob: vi.fn().mockImplementation((callback) => {
          callback(mockThumbnail)
        })
      }

      global.document = {
        createElement: vi.fn().mockReturnValue(mockCanvas)
      }

      global.URL = {
        createObjectURL: vi.fn().mockReturnValue('blob:mock-url'),
        revokeObjectURL: vi.fn()
      }

      global.Image = class MockImage {
        constructor() {
          setTimeout(() => {
            this.width = 1920
            this.height = 1080
            this.onload?.()
          }, 0)
        }
      }

      // Mock crypto.randomUUID
      global.crypto = {
        randomUUID: vi.fn().mockReturnValue('photo-123')
      }

      const result = await fileService.processFile(mockFile)

      expect(result).toEqual({
        photo: expect.objectContaining({
          id: 'photo-123',
          filename: 'vacation.jpg',
          fileSize: 2048576,
          mimeType: 'image/jpeg',
          metadata: expect.objectContaining({
            exif: mockExifData
          }),
          dateTaken: mockExifData.DateTimeOriginal,
          dateAdded: expect.any(Date)
        }),
        thumbnail: mockThumbnail
      })
    })

    it('should process multiple files in batch', async () => {
      const mockFiles = [
        new File(['data1'], 'photo1.jpg', { type: 'image/jpeg' }),
        new File(['data2'], 'photo2.jpg', { type: 'image/jpeg' }),
        new File(['data3'], 'photo3.jpg', { type: 'image/jpeg' })
      ]

      // Mock file processing to return different photos
      vi.spyOn(fileService, 'processFile').mockImplementation((file) => 
        Promise.resolve({
          photo: {
            id: `photo-${file.name}`,
            filename: file.name,
            filePath: URL.createObjectURL(file),
            thumbnailPath: `thumb-${file.name}`,
            dateAdded: new Date()
          },
          thumbnail: new Blob(['thumb'], { type: 'image/jpeg' })
        })
      )

      const results = await fileService.processFiles(mockFiles)

      expect(results).toHaveLength(3)
      expect(fileService.processFile).toHaveBeenCalledTimes(3)
      
      results.forEach((result, index) => {
        expect(result.photo.filename).toBe(mockFiles[index].name)
      })
    })

    it('should handle mixed valid and invalid files', async () => {
      const mockFiles = [
        new File(['data1'], 'valid.jpg', { type: 'image/jpeg' }),
        new File(['data2'], 'invalid.txt', { type: 'text/plain' }),
        new File(['data3'], 'also-valid.jpg', { type: 'image/jpeg' })
      ]

      const validFileResults = [
        {
          photo: { id: 'photo-1', filename: 'valid.jpg' },
          thumbnail: new Blob(['thumb1'], { type: 'image/jpeg' })
        },
        {
          photo: { id: 'photo-3', filename: 'also-valid.jpg' },
          thumbnail: new Blob(['thumb3'], { type: 'image/jpeg' })
        }
      ]

      vi.spyOn(fileService, 'processFile')
        .mockResolvedValueOnce(validFileResults[0])
        .mockRejectedValueOnce(new Error('Unsupported file type'))
        .mockResolvedValueOnce(validFileResults[1])

      const results = await fileService.processFiles(mockFiles)

      expect(results).toHaveLength(2)
      expect(results[0]).toEqual(validFileResults[0])
      expect(results[1]).toEqual(validFileResults[1])
    })
  })

  describe('Duplicate Detection', () => {
    it('should detect duplicate files by hash', async () => {
      const fileContent = 'same-content'
      const file1 = new File([fileContent], 'duplicate1.jpg', { type: 'image/jpeg' })
      const file2 = new File([fileContent], 'duplicate2.jpg', { type: 'image/jpeg' })

      // Mock crypto.subtle.digest for consistent hash
      global.crypto = {
        subtle: {
          digest: vi.fn().mockResolvedValue(
            new Uint8Array([1, 2, 3, 4, 5]) // Consistent hash
          )
        },
        randomUUID: vi.fn()
          .mockReturnValueOnce('photo-1')
          .mockReturnValueOnce('photo-2')
      }

      // Process first file and save to database
      const result1 = await fileService.processFile(file1)
      await databaseService.add('photos', result1.photo)

      // Process second file (duplicate)
      const result2 = await fileService.processFile(file2)

      // The second file should be detected as duplicate
      expect(result2.photo.isDuplicate).toBe(true)
      expect(result2.photo.originalPhotoId).toBe('photo-1')
    })

    it('should handle different files as unique', async () => {
      const file1 = new File(['content1'], 'unique1.jpg', { type: 'image/jpeg' })
      const file2 = new File(['content2'], 'unique2.jpg', { type: 'image/jpeg' })

      // Mock different hashes
      global.crypto = {
        subtle: {
          digest: vi.fn()
            .mockResolvedValueOnce(new Uint8Array([1, 2, 3, 4, 5]))
            .mockResolvedValueOnce(new Uint8Array([6, 7, 8, 9, 10]))
        },
        randomUUID: vi.fn()
          .mockReturnValueOnce('photo-1')
          .mockReturnValueOnce('photo-2')
      }

      const result1 = await fileService.processFile(file1)
      const result2 = await fileService.processFile(file2)

      expect(result1.photo.isDuplicate).toBeUndefined()
      expect(result2.photo.isDuplicate).toBeUndefined()
      expect(result1.photo.id).not.toBe(result2.photo.id)
    })
  })

  describe('Error Handling', () => {
    it('should handle corrupted image files', async () => {
      const corruptFile = new File(['corrupted-data'], 'corrupt.jpg', { 
        type: 'image/jpeg' 
      })

      // Mock all external dependencies to fail
      vi.mock('exifr', () => ({
        default: vi.fn().mockRejectedValue(new Error('Corrupt image'))
      }))

      global.Image = class MockImage {
        constructor() {
          setTimeout(() => {
            this.onerror?.(new Error('Failed to load image'))
          }, 0)
        }
      }

      // Should not throw, but return photo with minimal data
      const result = await fileService.processFile(corruptFile)

      expect(result.photo).toBeDefined()
      expect(result.photo.filename).toBe('corrupt.jpg')
      expect(result.photo.metadata.exif).toBeUndefined()
    })

    it('should handle processing timeout', async () => {
      const largeFile = new File(['x'.repeat(10 * 1024 * 1024)], 'large.jpg', { 
        type: 'image/jpeg' 
      })

      // Mock slow processing that times out
      vi.spyOn(fileService, 'processFile').mockImplementation(() => 
        new Promise((resolve, reject) => {
          setTimeout(() => reject(new Error('Processing timeout')), 100)
        })
      )

      const results = await fileService.processFiles([largeFile], { timeout: 50 })

      expect(results).toHaveLength(0)
    })
  })
})