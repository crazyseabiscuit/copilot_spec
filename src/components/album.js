/**
 * Album Component
 * Displays album with cover photo, metadata, and photo grid
 */

import { PhotoTile } from './photo-tile.js'

export class Album {
  /**
   * Create a new Album component
   * @param {Object} albumData - Album data
   * @param {Object} options - Configuration options
   * @param {Function} [options.onPhotoClick] - Photo click handler
   * @param {Function} [options.onAlbumClick] - Album click handler
   * @param {boolean} [options.showPhotoGrid=false] - Show photo grid inside album
   * @param {number} [options.photoTileSize=150] - Size of photo tiles in grid
   * @param {boolean} [options.draggable=false] - Enable drag and drop
   */
  constructor(albumData, options = {}) {
    this.album = albumData
    this.options = {
      onPhotoClick: options.onPhotoClick || null,
      onAlbumClick: options.onAlbumClick || null,
      showPhotoGrid: options.showPhotoGrid || false,
      photoTileSize: options.photoTileSize || 150,
      draggable: options.draggable || false
    }

    this.element = null
    this.coverElement = null
    this.photos = []
    this.photoTiles = []
  }

  /**
   * Render the album component
   * @returns {HTMLElement} Album element
   */
  render() {
    const albumElement = document.createElement('div')
    albumElement.className = 'album'
    albumElement.setAttribute('data-album-id', this.album.id)
    albumElement.setAttribute('draggable', this.options.draggable)

    // Album card
    const albumCard = document.createElement('div')
    albumCard.className = 'album-card'

    // Cover photo container
    const coverContainer = this.createCoverContainer()
    albumCard.appendChild(coverContainer)

    // Album info
    const albumInfo = this.createAlbumInfo()
    albumCard.appendChild(albumInfo)

    albumElement.appendChild(albumCard)

    // Photo grid (if enabled)
    if (this.options.showPhotoGrid) {
      const photoGrid = this.createPhotoGrid()
      albumElement.appendChild(photoGrid)
    }

    // Set up event listeners
    this.setupEventListeners(albumElement)

    this.element = albumElement
    return albumElement
  }

  /**
   * Create cover photo container
   * @returns {HTMLElement} Cover container element
   */
  createCoverContainer() {
    const coverContainer = document.createElement('div')
    coverContainer.className = 'album-cover-container'

    if (this.album.coverPhotoId) {
      // Show cover photo
      const coverPhoto = this.photos.find(p => p.id === this.album.coverPhotoId)
      if (coverPhoto) {
        this.coverElement = new PhotoTile(coverPhoto, {
          width: 300,
          height: 200,
          onClick: (photo) => this.handleCoverClick(photo)
        })
        coverContainer.appendChild(this.coverElement.render())
      } else {
        coverContainer.appendChild(this.createEmptyCover())
      }
    } else {
      // Show empty cover with placeholder
      coverContainer.appendChild(this.createEmptyCover())
    }

    return coverContainer
  }

  /**
   * Create empty cover placeholder
   * @returns {HTMLElement} Empty cover element
   */
  createEmptyCover() {
    const emptyCover = document.createElement('div')
    emptyCover.className = 'album-cover-empty'
    emptyCover.style.cssText = `
      width: 300px;
      height: 200px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 48px;
      border-radius: 8px;
      position: relative;
      overflow: hidden;
    `

    // Album icon
    const icon = document.createElement('div')
    icon.textContent = '📁'
    icon.style.cssText = `
      margin-bottom: 8px;
      opacity: 0.8;
    `
    emptyCover.appendChild(icon)

    // Photo count
    const count = document.createElement('div')
    count.textContent = `${this.album.photoCount || 0} photos`
    count.style.cssText = `
      font-size: 14px;
      font-weight: 500;
      opacity: 0.9;
    `
    emptyCover.appendChild(count)

    return emptyCover
  }

  /**
   * Create album information section
   * @returns {HTMLElement} Album info element
   */
  createAlbumInfo() {
    const albumInfo = document.createElement('div')
    albumInfo.className = 'album-info'
    albumInfo.style.cssText = `
      padding: 16px;
      text-align: left;
    `

    // Album name
    const albumName = document.createElement('h3')
    albumName.className = 'album-name'
    albumName.textContent = this.album.name
    albumName.style.cssText = `
      margin: 0 0 8px 0;
      font-size: 18px;
      font-weight: 600;
      color: #333;
      line-height: 1.3;
    `
    albumInfo.appendChild(albumName)

    // Album description
    if (this.album.description) {
      const albumDescription = document.createElement('p')
      albumDescription.className = 'album-description'
      albumDescription.textContent = this.album.description
      albumDescription.style.cssText = `
        margin: 0 0 12px 0;
        font-size: 14px;
        color: #666;
        line-height: 1.4;
      `
      albumInfo.appendChild(albumDescription)
    }

    // Album metadata
    const albumMeta = document.createElement('div')
    albumMeta.className = 'album-meta'
    albumMeta.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 13px;
      color: #888;
    `

    // Date range
    const dateRange = document.createElement('div')
    dateRange.className = 'album-date-range'
    dateRange.textContent = this.getFormattedDateRange()
    albumMeta.appendChild(dateRange)

    // Photo count
    const photoCount = document.createElement('div')
    photoCount.className = 'album-photo-count'
    photoCount.textContent = `${this.album.photoCount || 0} photos`
    albumMeta.appendChild(photoCount)

    // Creation type
    if (this.album.createdBy) {
      const creationType = document.createElement('div')
      creationType.className = 'album-creation-type'
      creationType.textContent = this.album.createdBy === 'auto' ? 'Auto-created' : 'Created by you'
      albumMeta.appendChild(creationType)
    }

    albumInfo.appendChild(albumMeta)

    return albumInfo
  }

  /**
   * Get formatted date range for album
   * @returns {string} Formatted date range
   */
  getFormattedDateRange() {
    if (!this.album.dateStart) return 'No date'

    const options = { year: 'numeric', month: 'short', day: 'numeric' }
    const start = this.album.dateStart.toLocaleDateString('en-US', options)
    
    if (!this.album.dateEnd) return start
    
    // If same day, show just one date
    if (this.album.dateStart.toDateString() === this.album.dateEnd.toDateString()) {
      return start
    }

    // Show date range
    const end = this.album.dateEnd.toLocaleDateString('en-US', options)
    return `${start} - ${end}`
  }

  /**
   * Create photo grid section
   * @returns {HTMLElement} Photo grid element
   */
  createPhotoGrid() {
    const gridContainer = document.createElement('div')
    gridContainer.className = 'album-photo-grid'
    gridContainer.style.cssText = `
      margin-top: 16px;
      padding: 0 16px 16px;
    `

    // Grid header
    const gridHeader = document.createElement('div')
    gridHeader.className = 'album-photo-grid-header'
    gridHeader.style.cssText = `
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    `

    const gridTitle = document.createElement('h4')
    gridTitle.textContent = 'Photos'
    gridTitle.style.cssText = `
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      color: #333;
    `
    gridHeader.appendChild(gridTitle)

    const gridCount = document.createElement('span')
    gridCount.textContent = `${this.photos.length} photos`
    gridCount.style.cssText = `
      font-size: 14px;
      color: #666;
    `
    gridHeader.appendChild(gridCount)

    gridContainer.appendChild(gridHeader)

    // Photo grid
    const photoGrid = document.createElement('div')
    photoGrid.className = 'photo-grid'
    photoGrid.style.cssText = `
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(${this.options.photoTileSize}px, 1fr));
      gap: 8px;
      min-height: 100px;
    `

    // Add photo tiles
    this.photos.forEach(photo => {
      const photoTile = new PhotoTile(photo, {
        width: this.options.photoTileSize,
        height: this.options.photoTileSize,
        onClick: (photo) => this.handlePhotoClick(photo)
      })
      
      const tileElement = photoTile.render()
      photoGrid.appendChild(tileElement)
      this.photoTiles.push(photoTile)
    })

    gridContainer.appendChild(photoGrid)

    return gridContainer
  }

  /**
   * Set up event listeners
   * @param {HTMLElement} albumElement - Album element
   */
  setupEventListeners(albumElement) {
    // Album click
    if (this.options.onAlbumClick) {
      albumElement.style.cursor = 'pointer'
      albumElement.addEventListener('click', (e) => {
        // Don't trigger if clicking on a photo tile
        if (!e.target.closest('.photo-tile')) {
          this.options.onAlbumClick(this.album, albumElement)
        }
      })
    }

    // Drag and drop
    if (this.options.draggable) {
      this.setupDragAndDrop(albumElement)
    }
  }

  /**
   * Set up drag and drop functionality
   * @param {HTMLElement} albumElement - Album element
   */
  setupDragAndDrop(albumElement) {
    let dragStartElement = null

    albumElement.addEventListener('dragstart', (e) => {
      dragStartElement = albumElement
      albumElement.classList.add('album-dragging')
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/html', albumElement.innerHTML)
    })

    albumElement.addEventListener('dragend', (e) => {
      albumElement.classList.remove('album-dragging')
      dragStartElement = null
    })

    albumElement.addEventListener('dragover', (e) => {
      e.preventDefault()
      if (dragStartElement && dragStartElement !== albumElement) {
        albumElement.classList.add('album-drag-over')
      }
    })

    albumElement.addEventListener('dragleave', (e) => {
      albumElement.classList.remove('album-drag-over')
    })

    albumElement.addEventListener('drop', (e) => {
      e.preventDefault()
      albumElement.classList.remove('album-drag-over')
      
      // Custom event for album reordering
      const reorderEvent = new CustomEvent('album-reorder', {
        detail: {
          fromAlbumId: dragStartElement.getAttribute('data-album-id'),
          toAlbumId: albumElement.getAttribute('data-album-id')
        }
      })
      document.dispatchEvent(reorderEvent)
    })
  }

  /**
   * Handle cover photo click
   * @param {Object} photo - Cover photo data
   */
  handleCoverClick(photo) {
    if (this.options.onPhotoClick) {
      this.options.onPhotoClick(photo, this)
    }
  }

  /**
   * Handle photo click in grid
   * @param {Object} photo - Photo data
   */
  handlePhotoClick(photo) {
    if (this.options.onPhotoClick) {
      this.options.onPhotoClick(photo, this)
    }
  }

  /**
   * Update album data
   * @param {Object} albumData - Updated album data
   */
  updateAlbum(albumData) {
    this.album = { ...this.album, ...albumData }
    
    if (this.element) {
      // Update album name
      const nameElement = this.element.querySelector('.album-name')
      if (nameElement) {
        nameElement.textContent = this.album.name
      }

      // Update description
      const descElement = this.element.querySelector('.album-description')
      if (descElement && this.album.description) {
        descElement.textContent = this.album.description
      }

      // Update metadata
      const dateRangeElement = this.element.querySelector('.album-date-range')
      if (dateRangeElement) {
        dateRangeElement.textContent = this.getFormattedDateRange()
      }

      const photoCountElement = this.element.querySelector('.album-photo-count')
      if (photoCountElement) {
        photoCountElement.textContent = `${this.album.photoCount || 0} photos`
      }
    }
  }

  /**
   * Set photos for this album
   * @param {Object[]} photos - Array of photo objects
   */
  setPhotos(photos) {
    this.photos = photos || []
    
    // Update cover if needed
    if (this.album.coverPhotoId) {
      const coverPhoto = this.photos.find(p => p.id === this.album.coverPhotoId)
      if (coverPhoto && this.coverElement) {
        this.coverElement.updatePhoto(coverPhoto)
      }
    }

    // Update photo grid if visible
    if (this.options.showPhotoGrid && this.element) {
      const existingGrid = this.element.querySelector('.album-photo-grid')
      if (existingGrid) {
        existingGrid.remove()
      }
      
      const newGrid = this.createPhotoGrid()
      this.element.appendChild(newGrid)
    }
  }

  /**
   * Set cover photo
   * @param {Object} photo - Photo to use as cover
   */
  setCoverPhoto(photo) {
    this.album.coverPhotoId = photo.id
    
    if (this.element) {
      const coverContainer = this.element.querySelector('.album-cover-container')
      if (coverContainer) {
        coverContainer.innerHTML = ''
        
        this.coverElement = new PhotoTile(photo, {
          width: 300,
          height: 200,
          onClick: (photo) => this.handleCoverClick(photo)
        })
        coverContainer.appendChild(this.coverElement.render())
      }
    }
  }

  /**
   * Show loading state
   */
  showLoading() {
    if (this.element) {
      this.element.classList.add('album-loading')
      
      // Add loading overlay
      const loadingOverlay = document.createElement('div')
      loadingOverlay.className = 'album-loading-overlay'
      loadingOverlay.style.cssText = `
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(255,255,255,0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10;
        border-radius: 8px;
      `
      
      const spinner = document.createElement('div')
      spinner.style.cssText = `
        width: 40px;
        height: 40px;
        border: 4px solid #f3f3f3;
        border-top: 4px solid #3498db;
        border-radius: 50%;
        animation: spin 1s linear infinite;
      `
      
      loadingOverlay.appendChild(spinner)
      this.element.appendChild(loadingOverlay)
    }
  }

  /**
   * Hide loading state
   */
  hideLoading() {
    if (this.element) {
      this.element.classList.remove('album-loading')
      
      const loadingOverlay = this.element.querySelector('.album-loading-overlay')
      if (loadingOverlay) {
        loadingOverlay.remove()
      }
    }
  }

  /**
   * Destroy the album component and clean up resources
   */
  destroy() {
    // Destroy photo tiles
    this.photoTiles.forEach(tile => tile.destroy())
    this.photoTiles = []

    // Remove element
    if (this.element) {
      this.element.remove()
      this.element = null
    }

    this.coverElement = null
    this.photos = []
  }
}

export default Album