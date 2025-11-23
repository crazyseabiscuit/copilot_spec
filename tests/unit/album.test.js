/**
 * Unit tests for Album model
 * Following TDD approach - tests written before implementation
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { Album } from '../../src/models/album.js'

describe('Album Model', () => {
  describe('Album Creation', () => {
    it('should create an album with required fields', () => {
      const albumData = {
        name: 'Weekend Trip',
        dateStart: new Date('2023-01-01'),
        dateEnd: new Date('2023-01-01')
      }

      // This test will fail until Album model is implemented
      const album = new Album(albumData)

      expect(album.id).toBeDefined()
      expect(album.name).toBe('Weekend Trip')
      expect(album.dateStart).toEqual(new Date('2023-01-01'))
      expect(album.dateEnd).toEqual(new Date('2023-01-01'))
      expect(album.photoCount).toBe(0)
      expect(album.createdBy).toBe('user')
      expect(album.dateCreated).toBeInstanceOf(Date)
      expect(album.dateModified).toBeInstanceOf(Date)
      expect(album.sortOrder).toBe(0)
    })

    it('should generate unique ID for each album', () => {
      const albumData1 = { name: 'Album 1', dateStart: new Date(), dateEnd: new Date() }
      const albumData2 = { name: 'Album 2', dateStart: new Date(), dateEnd: new Date() }

      const album1 = new Album(albumData1)
      const album2 = new Album(albumData2)

      expect(album1.id).not.toBe(album2.id)
    })

    it('should set default values when optional fields missing', () => {
      const albumData = {
        name: 'Test Album',
        dateStart: new Date('2023-01-01'),
        dateEnd: new Date('2023-01-01')
      }

      const album = new Album(albumData)

      expect(album.description).toBe('')
      expect(album.coverPhotoId).toBeNull()
      expect(album.photoCount).toBe(0)
      expect(album.sortOrder).toBe(0)
      expect(album.createdBy).toBe('user')
    })

    it('should accept optional description and cover photo', () => {
      const albumData = {
        name: 'Vacation Photos',
        description: 'Trip to the beach',
        dateStart: new Date('2023-06-01'),
        dateEnd: new Date('2023-06-05'),
        coverPhotoId: 'photo-123'
      }

      const album = new Album(albumData)

      expect(album.description).toBe('Trip to the beach')
      expect(album.coverPhotoId).toBe('photo-123')
    })
  })

  describe('Album Validation', () => {
    it('should validate required name field', () => {
      const albumData = {
        dateStart: new Date(),
        dateEnd: new Date()
      }

      expect(() => new Album(albumData)).toThrow('name is required')
    })

    it('should validate name is not empty', () => {
      const albumData = {
        name: '',
        dateStart: new Date(),
        dateEnd: new Date()
      }

      expect(() => new Album(albumData)).toThrow('name cannot be empty')
    })

    it('should validate required dateStart field', () => {
      const albumData = {
        name: 'Test Album',
        dateEnd: new Date()
      }

      expect(() => new Album(albumData)).toThrow('dateStart is required')
    })

    it('should validate required dateEnd field', () => {
      const albumData = {
        name: 'Test Album',
        dateStart: new Date()
      }

      expect(() => new Album(albumData)).toThrow('dateEnd is required')
    })

    it('should validate dateEnd is after or equal to dateStart', () => {
      const albumData = {
        name: 'Test Album',
        dateStart: new Date('2023-01-05'),
        dateEnd: new Date('2023-01-01')
      }

      expect(() => new Album(albumData)).toThrow('dateEnd must be after or equal to dateStart')
    })
  })

  describe('Album Photo Management', () => {
    let album

    beforeEach(() => {
      album = new Album({
        name: 'Test Album',
        dateStart: new Date('2023-01-01'),
        dateEnd: new Date('2023-01-01')
      })
    })

    it('should add photo to album', () => {
      const photoId = 'photo-123'

      album.addPhoto(photoId)

      expect(album.photoCount).toBe(1)
      expect(album.hasPhoto(photoId)).toBe(true)
    })

    it('should remove photo from album', () => {
      const photoId = 'photo-123'
      album.addPhoto(photoId)

      album.removePhoto(photoId)

      expect(album.photoCount).toBe(0)
      expect(album.hasPhoto(photoId)).toBe(false)
    })

    it('should not add duplicate photos', () => {
      const photoId = 'photo-123'

      album.addPhoto(photoId)
      album.addPhoto(photoId)

      expect(album.photoCount).toBe(1)
    })

    it('should handle removing non-existent photo', () => {
      const photoId = 'non-existent'

      expect(() => album.removePhoto(photoId)).not.toThrow()
      expect(album.photoCount).toBe(0)
    })
  })

  describe('Album Serialization', () => {
    it('should serialize to plain object for database storage', () => {
      const albumData = {
        name: 'Test Album',
        description: 'Test description',
        dateStart: new Date('2023-01-01'),
        dateEnd: new Date('2023-01-01'),
        coverPhotoId: 'photo-123'
      }

      const album = new Album(albumData)
      album.addPhoto('photo-123')
      album.addPhoto('photo-456')

      const serialized = album.toObject()

      expect(serialized).toEqual({
        id: album.id,
        name: 'Test Album',
        description: 'Test description',
        dateStart: album.dateStart,
        dateEnd: album.dateEnd,
        coverPhotoId: 'photo-123',
        photoCount: 2,
        createdBy: 'user',
        dateCreated: album.dateCreated,
        dateModified: album.dateModified,
        sortOrder: 0
      })
    })

    it('should create album from plain object', () => {
      const albumObject = {
        id: 'test-id',
        name: 'Test Album',
        description: 'Test description',
        dateStart: new Date('2023-01-01').toISOString(),
        dateEnd: new Date('2023-01-01').toISOString(),
        coverPhotoId: 'photo-123',
        photoCount: 2,
        createdBy: 'auto',
        dateCreated: new Date().toISOString(),
        dateModified: new Date().toISOString(),
        sortOrder: 1
      }

      const album = Album.fromObject(albumObject)

      expect(album.id).toBe('test-id')
      expect(album.name).toBe('Test Album')
      expect(album.description).toBe('Test description')
      expect(album.photoCount).toBe(2)
      expect(album.createdBy).toBe('auto')
      expect(album.sortOrder).toBe(1)
    })
  })

  describe('Album Calculations and Formatting', () => {
    it('should format date range for single day album', () => {
      const albumData = {
        name: 'Single Day',
        dateStart: new Date('2023-01-01'),
        dateEnd: new Date('2023-01-01')
      }

      const album = new Album(albumData)

      expect(album.getFormattedDateRange()).toBe('January 1, 2023')
    })

    it('should format date range for multi-day album', () => {
      const albumData = {
        name: 'Multi Day',
        dateStart: new Date('2023-01-01'),
        dateEnd: new Date('2023-01-05')
      }

      const album = new Album(albumData)

      expect(album.getFormattedDateRange()).toBe('January 1, 2023 - January 5, 2023')
    })

    it('should update date modified when properties change', () => {
      const albumData = {
        name: 'Original Name',
        dateStart: new Date('2023-01-01'),
        dateEnd: new Date('2023-01-01')
      }

      const album = new Album(albumData)
      const originalModified = album.dateModified

      // Wait a moment to ensure different timestamp
      setTimeout(() => {
        album.name = 'Updated Name'
        expect(album.dateModified).not.toEqual(originalModified)
      }, 10)
    })
  })

  describe('Album Creation Type', () => {
    it('should support different creation types', () => {
      const autoAlbum = new Album({
        name: 'Auto Album',
        dateStart: new Date(),
        dateEnd: new Date(),
        createdBy: 'auto'
      })

      const userAlbum = new Album({
        name: 'User Album',
        dateStart: new Date(),
        dateEnd: new Date(),
        createdBy: 'user'
      })

      expect(autoAlbum.createdBy).toBe('auto')
      expect(userAlbum.createdBy).toBe('user')
    })

    it('should validate creation type', () => {
      const albumData = {
        name: 'Test Album',
        dateStart: new Date(),
        dateEnd: new Date(),
        createdBy: 'invalid'
      }

      expect(() => new Album(albumData)).toThrow('createdBy must be either "user" or "auto"')
    })
  })
})