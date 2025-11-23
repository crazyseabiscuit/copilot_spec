/**
 * Photo Albums Application - Main Entry Point
 * Local-first photo album organization with automatic date-based grouping
 */

import { databaseService } from './services/database.js'
import { fileService } from './services/file-handler.js'
import { eventBus } from './utils/event-bus.js'
import { errorHandler, logger } from './utils/error-handler.js'
import { config } from './utils/config.js'
import { performanceMonitor } from './utils/performance-monitor.js'

/**
 * Main application class
 */
class PhotoAlbumsApp {
  constructor() {
    this.albums = []
    this.photos = []
    this.currentView = 'albums'
    this.currentAlbum = null
    this.isLoading = false
    this.searchQuery = ''
    
    this.init()
  }

  /**
   * Initialize the application
   */
  async init() {
    const endInit = performanceMonitor.startOperation('app-initialization')
    
    try {
      logger.info('Initializing Photo Albums Application...')
      
      // Initialize configuration
      await config.init()
      
      // Initialize database
      await databaseService.init()
      
      // Setup event listeners
      this.setupEventListeners()
      
      // Setup UI event handlers
      this.setupUIHandlers()
      
      // Load initial data
      await this.loadInitialData()
      
      // Hide loading screen
      this.hideLoadingScreen()
      
      const duration = endInit()
      logger.info(`Application initialized in ${duration}ms`)
      
      // Emit ready event
      eventBus.emit('app-ready', { albums: this.albums, photos: this.photos })
      
    } catch (error) {
      errorHandler.handleError(error, { context: 'app-init' })
      this.showError('Failed to initialize application. Please refresh the page.')
    }
  }

  /**
   * Setup application event listeners
   */
  setupEventListeners() {
    // Error handling
    eventBus.on('error', ({ error, userMessage, severity }) => {
      logger.error('Application error', error)
      this.showError(userMessage, severity)
    })

    // Success messages
    eventBus.on('success', ({ message }) => {
      this.showSuccess(message)
    })

    // File processing events
    eventBus.on('files-processed', ({ processed, errors }) => {
      this.handleFilesProcessed(processed, errors)
    })

    // Album changes
    eventBus.on('albums-updated', (albums) => {
      this.albums = albums
      this.renderAlbums()
    })

    // Search events
    eventBus.on('search-query', (query) => {
      this.searchQuery = query
      this.handleSearch(query)
    })
  }

  /**
   * Setup UI event handlers
   */
  setupUIHandlers() {
    // File input handler
    const fileInput = document.getElementById('file-input')
    if (fileInput) {
      fileInput.addEventListener('change', this.handleFileSelect.bind(this))
    }

    // Drop zone handler
    const dropZone = document.getElementById('drop-zone')
    if (dropZone) {
      dropZone.addEventListener('click', () => fileInput.click())
      
      dropZone.addEventListener('dragover', this.handleDragOver.bind(this))
      dropZone.addEventListener('drop', this.handleDrop.bind(this))
      dropZone.addEventListener('dragleave', this.handleDragLeave.bind(this))
    }

    // Search toggle
    const searchToggle = document.getElementById('search-toggle')
    if (searchToggle) {
      searchToggle.addEventListener('click', this.toggleSearch.bind(this))
    }

    // Search input
    const searchInput = document.getElementById('search-input')
    if (searchInput) {
      searchInput.addEventListener('input', this.debounce(this.handleSearchInput.bind(this), 300))
    }

    // Search clear
    const searchClear = document.getElementById('search-clear')
    if (searchClear) {
      searchClear.addEventListener('click', this.clearSearch.bind(this))
    }

    // Back to albums button
    const backBtn = document.getElementById('back-to-albums')
    if (backBtn) {
      backBtn.addEventListener('click', this.showAlbumView.bind(this))
    }

    // Settings toggle
    const settingsToggle = document.getElementById('settings-toggle')
    if (settingsToggle) {
      settingsToggle.addEventListener('click', this.showSettings.bind(this))
    }

    // Modal close
    const modalClose = document.getElementById('modal-close')
    if (modalClose) {
      modalClose.addEventListener('click', this.closeModal.bind(this))
    }

    // Modal background click to close
    const modal = document.getElementById('photo-modal')
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          this.closeModal()
        }
      })
    }

    // Theme detection
    if (window.matchMedia) {
      const darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)')
      darkModeQuery.addEventListener('change', () => {
        this.applyTheme()
      })
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', this.handleKeyboard.bind(this))
  }

  /**
   * Load initial data
   */
  async loadInitialData() {
    const endLoad = performanceMonitor.startOperation('load-initial-data')
    
    try {
      // Load albums
      this.albums = await databaseService.getAll('albums')
      
      // Sort albums by sort order
      this.albums.sort((a, b) => a.sortOrder - b.sortOrder)
      
      logger.info(`Loaded ${this.albums.length} albums`)
      
      // Load photos count (for display purposes)
      const allPhotos = await databaseService.getAll('photos')
      this.photos = allPhotos
      
      logger.info(`Loaded ${this.photos.length} photos`)
      
      // Render initial view
      this.renderAlbums()
      
      const duration = endLoad()
      logger.info(`Initial data loaded in ${duration}ms`)
      
    } catch (error) {
      errorHandler.handleError(error, { context: 'load-initial-data' })
      throw error
    }
  }

  /**
   * Render albums view
   */
  renderAlbums() {
    const albumGrid = document.getElementById('album-grid')
    if (!albumGrid) return

    if (this.albums.length === 0) {
      albumGrid.innerHTML = `
        <div class="empty-state">
          <h2>No Albums Yet</h2>
          <p>Start by adding some photos to create your first album!</p>
          <p>Photos will be automatically organized by date.</p>
        </div>
      `
      return
    }

    albumGrid.innerHTML = this.albums.map(album => `
      <div class="album-card" data-album-id="${album.id}">
        <div class="album-cover">
          ${album.coverPhotoId ? 
            `<img src="${this.getThumbnailUrl(album.coverPhotoId)}" alt="${album.name}">` :
            `<div class="album-placeholder">📷</div>`
          }
        </div>
        <div class="album-info">
          <h3 class="album-name">${album.name}</h3>
          <p class="album-date">${this.formatDateRange(album.dateStart, album.dateEnd)}</p>
          <p class="album-count">${album.photoCount} photos</p>
        </div>
        <div class="album-actions">
          <button class="btn btn-secondary" onclick="app.openAlbum('${album.id}')">
            View
          </button>
        </div>
      </div>
    `).join('')
  }

  /**
   * Handle file selection
   */
  async handleFileSelect(event) {
    const files = Array.from(event.target.files)
    if (files.length > 0) {
      await this.processFiles(files)
    }
  }

  /**
   * Handle drag over
   */
  handleDragOver(event) {
    event.preventDefault()
    event.currentTarget.classList.add('drag-over')
  }

  /**
   * Handle drag leave
   */
  handleDragLeave(event) {
    event.currentTarget.classList.remove('drag-over')
  }

  /**
   * Handle file drop
   */
  async handleDrop(event) {
    event.preventDefault()
    event.currentTarget.classList.remove('drag-over')
    
    const files = Array.from(event.dataTransfer.files)
    if (files.length > 0) {
      await this.processFiles(files)
    }
  }

  /**
   * Process files
   */
  async processFiles(files) {
    if (files.length === 0) return

    this.setLoading(true)
    const message = this.showInfo(`Processing ${files.length} photo${files.length > 1 ? 's' : ''}...`)

    try {
      const processedFiles = await fileService.processFiles(files)
      
      // Save processed photos to database
      const savedPhotos = []
      for (const processed of processedFiles) {
        try {
          await databaseService.add('photos', processed.photo)
          savedPhotos.push(processed.photo)
        } catch (error) {
          logger.error(`Failed to save photo ${processed.photo.filename}`, error)
        }
      }

      // Create or update albums based on photos
      await this.createAlbumsFromPhotos(savedPhotos)

      // Refresh data
      await this.loadInitialData()

      const successMessage = `Successfully added ${savedPhotos.length} photo${savedPhotos.length > 1 ? 's' : ''}!`
      this.hideMessage(message)
      this.showSuccess(successMessage)
      
      eventBus.emit('files-processed', { 
        processed: processedFiles, 
        errors: files.length - processedFiles.length 
      })

    } catch (error) {
      errorHandler.handleError(error, { context: 'process-files' })
      this.hideMessage(message)
      this.showError('Failed to process photos. Please try again.')
    } finally {
      this.setLoading(false)
    }
  }

  /**
   * Create albums from photos (group by date)
   */
  async createAlbumsFromPhotos(photos) {
    const photoGroups = this.groupPhotosByDate(photos)
    
    for (const group of photoGroups) {
      try {
        // Check if album already exists for this date
        const existingAlbums = await databaseService.getAllByIndex('albums', 'by-dateRange', 
          [group.dateStart, group.dateStart]
        )
        
        let album
        if (existingAlbums.length > 0) {
          album = existingAlbums[0]
          // Update existing album
          album.photoCount += group.photos.length
          album.dateModified = new Date()
          await databaseService.update('albums', album)
        } else {
          // Create new album
          album = {
            id: crypto.randomUUID(),
            name: this.generateAlbumName(group.date),
            description: `Photos from ${this.formatDate(group.date)}`,
            dateStart: group.dateStart,
            dateEnd: group.dateEnd,
            coverPhotoId: group.photos[0].id, // First photo as cover
            photoCount: group.photos.length,
            createdBy: 'auto',
            dateCreated: new Date(),
            dateModified: new Date(),
            sortOrder: this.albums.length
          }
          
          await databaseService.add('albums', album)
          
          // Add photos to album junction table
          for (const photo of group.photos) {
            await databaseService.add('albumPhotos', {
              albumId: album.id,
              photoId: photo.id,
              dateAdded: new Date(),
              addedBy: 'auto'
            })
          }
        }
      } catch (error) {
        logger.error(`Failed to create album for date ${group.date}`, error)
      }
    }
  }

  /**
   * Group photos by date
   */
  groupPhotosByDate(photos) {
    const groups = {}
    
    photos.forEach(photo => {
      const date = photo.dateTaken || photo.dateAdded
      const dateKey = this.getDateKey(date)
      
      if (!groups[dateKey]) {
        groups[dateKey] = {
          date,
          photos: [],
          dateStart: new Date(date.getFullYear(), date.getMonth(), date.getDate()),
          dateEnd: new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999)
        }
      }
      
      groups[dateKey].photos.push(photo)
    })
    
    return Object.values(groups).sort((a, b) => b.date - a.date)
  }

  /**
   * Get date key for grouping
   */
  getDateKey(date) {
    return date.toISOString().split('T')[0] // YYYY-MM-DD
  }

  /**
   * Generate album name from date
   */
  generateAlbumName(date) {
    const options = { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    }
    return date.toLocaleDateString('en-US', options)
  }

  /**
   * Format date
   */
  formatDate(date) {
    return date.toLocaleDateString()
  }

  /**
   * Format date range
   */
  formatDateRange(startDate, endDate) {
    if (startDate.toDateString() === endDate.toDateString()) {
      return this.formatDate(startDate)
    }
    return `${this.formatDate(startDate)} - ${this.formatDate(endDate)}`
  }

  /**
   * Open album view
   */
  async openAlbum(albumId) {
    const endOpen = performanceMonitor.startOperation('open-album')
    
    try {
      const album = await databaseService.get('albums', albumId)
      if (!album) {
        this.showError('Album not found')
        return
      }

      this.currentAlbum = album
      this.showPhotoView()
      
      // Load photos for this album
      await this.loadAlbumPhotos(albumId)
      
      const duration = endOpen()
      logger.info(`Opened album "${album.name}" in ${duration}ms`)
      
    } catch (error) {
      errorHandler.handleError(error, { context: 'open-album' })
      this.showError('Failed to open album')
    }
  }

  /**
   * Load photos for an album
   */
  async loadAlbumPhotos(albumId) {
    try {
      // Get photo IDs from junction table
      const albumPhotos = await databaseService.getAllByIndex('albumPhotos', 'by-album', albumId)
      const photoIds = albumPhotos.map(ap => ap.photoId)
      
      // Get photos
      if (photoIds.length > 0) {
        const photos = await databaseService.getAll('photos')
        const albumPhotosList = photos.filter(photo => photoIds.includes(photo.id))
        
        // Sort by date taken
        albumPhotosList.sort((a, b) => {
          const dateA = a.dateTaken || a.dateAdded
          const dateB = b.dateTaken || b.dateAdded
          return new Date(dateB) - new Date(dateA)
        })
        
        this.renderPhotos(albumPhotosList)
        this.updatePhotoCount(albumPhotosList.length)
      } else {
        this.renderPhotos([])
        this.updatePhotoCount(0)
      }
      
    } catch (error) {
      errorHandler.handleError(error, { context: 'load-album-photos' })
      this.showError('Failed to load album photos')
    }
  }

  /**
   * Render photos in photo view
   */
  renderPhotos(photos) {
    const photoGrid = document.getElementById('photo-grid')
    if (!photoGrid) return

    if (photos.length === 0) {
      photoGrid.innerHTML = `
        <div class="empty-state">
          <h3>No Photos</h3>
          <p>This album doesn't contain any photos yet.</p>
        </div>
      `
      return
    }

    photoGrid.innerHTML = photos.map(photo => `
      <div class="photo-tile" data-photo-id="${photo.id}">
        <div class="photo-thumbnail">
          <img 
            src="${photo.thumbnailPath}" 
            alt="${photo.filename}"
            loading="lazy"
            onclick="app.openPhoto('${photo.id}')"
          >
          <div class="photo-overlay">
            <button class="btn btn-small" onclick="app.openPhoto('${photo.id}')">
              View
            </button>
          </div>
        </div>
        <div class="photo-info">
          <p class="photo-name">${photo.filename}</p>
          <p class="photo-date">${this.formatDate(photo.dateTaken || photo.dateAdded)}</p>
        </div>
      </div>
    `).join('')
  }

  /**
   * Update photo count display
   */
  updatePhotoCount(count) {
    const photoCount = document.getElementById('photo-count')
    if (photoCount) {
      photoCount.textContent = `${count} photo${count !== 1 ? 's' : ''}`
    }
  }

  /**
   * Open photo modal
   */
  openPhoto(photoId) {
    const photo = this.photos.find(p => p.id === photoId)
    if (!photo) return

    const modal = document.getElementById('photo-modal')
    const modalImage = document.getElementById('modal-image')
    const modalFilename = document.getElementById('modal-filename')
    const modalMetadata = document.getElementById('modal-metadata')

    if (modal && modalImage && modalFilename && modalMetadata) {
      modalImage.src = photo.filePath || photo.thumbnailPath
      modalFilename.textContent = photo.filename
      
      // Display metadata
      const metadataHtml = this.formatPhotoMetadata(photo.metadata)
      modalMetadata.innerHTML = metadataHtml
      
      modal.style.display = 'flex'
    }
  }

  /**
   * Format photo metadata for display
   */
  formatPhotoMetadata(metadata) {
    const exif = metadata.exif || {}
    const metadataItems = []

    if (exif.DateTimeOriginal) {
      metadataItems.push(`<strong>Taken:</strong> ${this.formatDate(exif.DateTimeOriginal)}`)
    }
    if (exif.Make && exif.Model) {
      metadataItems.push(`<strong>Camera:</strong> ${exif.Make} ${exif.Model}`)
    }
    if (exif.FNumber) {
      metadataItems.push(`<strong>Aperture:</strong> f/${exif.FNumber}`)
    }
    if (exif.ExposureTime) {
      metadataItems.push(`<strong>Exposure:</strong> ${this.formatExposure(exif.ExposureTime)}`)
    }
    if (exif.ISO) {
      metadataItems.push(`<strong>ISO:</strong> ${exif.ISO}`)
    }
    if (photo.width && photo.height) {
      metadataItems.push(`<strong>Dimensions:</strong> ${photo.width} × ${photo.height}`)
    }
    if (photo.fileSize) {
      metadataItems.push(`<strong>Size:</strong> ${this.formatFileSize(photo.fileSize)}`)
    }

    return metadataItems.length > 0 ? 
      metadataItems.map(item => `<div>${item}</div>`).join('') :
      '<div>No metadata available</div>'
  }

  /**
   * Format exposure time
   */
  formatExposure(exposure) {
    if (exposure >= 1) {
      return `${exposure}s`
    }
    return `1/${Math.round(1/exposure)}s`
  }

  /**
   * Format file size
   */
  formatFileSize(bytes) {
    const units = ['B', 'KB', 'MB', 'GB']
    let size = bytes
    let unitIndex = 0

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024
      unitIndex++
    }

    return `${size.toFixed(1)} ${units[unitIndex]}`
  }

  /**
   * Close modal
   */
  closeModal() {
    const modal = document.getElementById('photo-modal')
    if (modal) {
      modal.style.display = 'none'
    }
  }

  /**
   * Show albums view
   */
  showAlbumView() {
    this.currentView = 'albums'
    this.currentAlbum = null

    document.getElementById('album-view').style.display = 'block'
    document.getElementById('photo-view').style.display = 'none'
    
    // Update header
    document.querySelector('.view-header h2').textContent = 'Albums'
    document.getElementById('back-to-albums').style.display = 'none'
    
    // Re-render albums with updated data
    this.renderAlbums()
  }

  /**
   * Show photo view
   */
  showPhotoView() {
    this.currentView = 'photos'

    document.getElementById('album-view').style.display = 'none'
    document.getElementById('photo-view').style.display = 'block'
    
    // Update header
    document.querySelector('.view-header h2').textContent = this.currentAlbum.name
    document.getElementById('back-to-albums').style.display = 'inline-block'
  }

  /**
   * Toggle search visibility
   */
  toggleSearch() {
    const searchContainer = document.getElementById('search-container')
    const searchInput = document.getElementById('search-input')
    
    if (searchContainer.style.display === 'none') {
      searchContainer.style.display = 'block'
      searchInput.focus()
    } else {
      searchContainer.style.display = 'none'
      this.clearSearch()
    }
  }

  /**
   * Handle search input
   */
  handleSearchInput(event) {
    const query = event.target.value.trim()
    eventBus.emit('search-query', query)
  }

  /**
   * Clear search
   */
  clearSearch() {
    const searchInput = document.getElementById('search-input')
    if (searchInput) {
      searchInput.value = ''
    }
    this.searchQuery = ''
    this.handleSearch('')
  }

  /**
   * Handle search
   */
  async handleSearch(query) {
    // This is a basic search implementation
    // In a real implementation, you'd have more sophisticated search
    
    if (!query) {
      if (this.currentView === 'albums') {
        this.renderAlbums()
      } else if (this.currentView === 'photos') {
        // Re-load current album photos
        if (this.currentAlbum) {
          await this.loadAlbumPhotos(this.currentAlbum.id)
        }
      }
      return
    }

    const results = this.photos.filter(photo => {
      const searchLower = query.toLowerCase()
      return (
        photo.filename.toLowerCase().includes(searchLower) ||
        JSON.stringify(photo.metadata).toLowerCase().includes(searchLower)
      )
    })

    if (this.currentView === 'photos' && this.currentAlbum) {
      // Filter photos within current album
      const albumPhotos = results.filter(photo => {
        // This would need a database query to check if photo is in album
        // For now, we'll just show all search results
        return true
      })
      this.renderPhotos(albumPhotos)
      this.updatePhotoCount(albumPhotos.length)
    } else {
      // Show search results as albums or photos
      // This is simplified - you might want to create a search results view
      logger.info(`Found ${results.length} photos matching "${query}"`)
    }
  }

  /**
   * Show settings
   */
  showSettings() {
    // Implementation for settings modal/dialog
    logger.info('Settings clicked (not implemented)')
    this.showInfo('Settings panel coming soon!')
  }

  /**
   * Handle keyboard shortcuts
   */
  handleKeyboard(event) {
    // ESC key
    if (event.key === 'Escape') {
      if (document.getElementById('photo-modal').style.display !== 'none') {
        this.closeModal()
      } else if (this.currentView === 'photos') {
        this.showAlbumView()
      }
    }
    
    // Ctrl/Cmd + F for search
    if ((event.ctrlKey || event.metaKey) && event.key === 'f') {
      event.preventDefault()
      this.toggleSearch()
    }
  }

  /**
   * Utility: Debounce function
   */
  debounce(func, wait) {
    let timeout
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout)
        func(...args)
      }
      clearTimeout(timeout)
      timeout = setTimeout(later, wait)
    }
  }

  /**
   * Show loading state
   */
  setLoading(isLoading) {
    this.isLoading = isLoading
    
    const loadingElement = document.getElementById('loading')
    const appElement = document.getElementById('app')
    
    if (loadingElement && appElement) {
      loadingElement.style.display = isLoading ? 'flex' : 'none'
      appElement.style.display = isLoading ? 'none' : 'block'
    }
  }

  /**
   * Hide loading screen
   */
  hideLoadingScreen() {
    const loadingElement = document.getElementById('loading')
    const appElement = document.getElementById('app')
    
    if (loadingElement && appElement) {
      loadingElement.style.display = 'none'
      appElement.style.display = 'block'
    }
  }

  /**
   * Show message
   */
  showMessage(message, type = 'info', duration = 5000) {
    const container = document.getElementById('message-container')
    if (!container) return

    const messageElement = document.createElement('div')
    messageElement.className = `message message-${type}`
    messageElement.textContent = message

    container.appendChild(messageElement)

    // Auto-remove after duration
    setTimeout(() => {
      if (messageElement.parentNode) {
        messageElement.parentNode.removeChild(messageElement)
      }
    }, duration)
  }

  /**
   * Show info message
   */
  showInfo(message) {
    this.showMessage(message, 'info')
  }

  /**
   * Show success message
   */
  showSuccess(message) {
    this.showMessage(message, 'success')
  }

  /**
   * Show error message
   */
  showError(message, severity = 'high') {
    this.showMessage(message, 'error')
  }

  /**
   * Hide message
   */
  hideMessage(messageElement) {
    if (messageElement && messageElement.parentNode) {
      messageElement.parentNode.removeChild(messageElement)
    }
  }

  /**
   * Apply theme
   */
  applyTheme() {
    const theme = config.getCurrentTheme()
    const themeConfig = config.getThemeConfig()
    
    document.documentElement.style.setProperty('--primary-color', themeConfig.primary)
    document.documentElement.style.setProperty('--secondary-color', themeConfig.secondary)
    document.documentElement.style.setProperty('--background-color', themeConfig.background)
    document.documentElement.style.setProperty('--surface-color', themeConfig.surface)
    document.documentElement.style.setProperty('--text-color', themeConfig.text)
    document.documentElement.style.setProperty('--border-color', themeConfig.border)
    
    document.body.className = theme === 'dark' ? 'dark-theme' : ''
  }
}

// Initialize application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.app = new PhotoAlbumsApp()
})

// Export for testing
export { PhotoAlbumsApp }