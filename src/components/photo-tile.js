/**
 * Photo Tile Component
 * Displays individual photos in a grid layout with lazy loading and interaction
 */

export class PhotoTile {
  /**
   * Create a new PhotoTile component
   * @param {Object} photo - Photo data
   * @param {Object} options - Configuration options
   * @param {number} [options.width=200] - Tile width
   * @param {number} [options.height=200] - Tile height
   * @param {boolean} [options.lazy=true] - Enable lazy loading
   * @param {Function} [options.onClick] - Click handler
   * @param {Function} [options.onLoad] - Load handler
   * @param {Function} [options.onError] - Error handler
   */
  constructor(photo, options = {}) {
    this.photo = photo
    this.options = {
      width: options.width || 200,
      height: options.height || 200,
      lazy: options.lazy !== false,
      onClick: options.onClick || null,
      onLoad: options.onLoad || null,
      onError: options.onError || null,
      showDetails: options.showDetails || false
    }

    this.element = null
    this.imageElement = null
    this.isLoaded = false
    this.isInView = false
    this.intersectionObserver = null
  }

  /**
   * Create the photo tile DOM element
   * @returns {HTMLElement} Photo tile element
   */
  render() {
    const tile = document.createElement('div')
    tile.className = 'photo-tile'
    tile.style.width = `${this.options.width}px`
    tile.style.height = `${this.options.height}px`
    tile.setAttribute('data-photo-id', this.photo.id)

    // Image container
    const imageContainer = document.createElement('div')
    imageContainer.className = 'photo-tile-image-container'
    
    // Create image element
    this.imageElement = document.createElement('img')
    this.imageElement.className = 'photo-tile-image'
    this.imageElement.alt = this.photo.filename
    this.imageElement.style.width = '100%'
    this.imageElement.style.height = '100%'
    this.imageElement.style.objectFit = 'cover'

    // Set up lazy loading if enabled
    if (this.options.lazy) {
      this.setupLazyLoading(imageContainer)
    } else {
      this.loadImage()
    }

    imageContainer.appendChild(this.imageElement)
    tile.appendChild(imageContainer)

    // Add details if requested
    if (this.options.showDetails) {
      const details = this.createDetailsElement()
      tile.appendChild(details)
    }

    // Add loading indicator
    const loadingIndicator = this.createLoadingIndicator()
    imageContainer.appendChild(loadingIndicator)

    // Add click handler
    if (this.options.onClick) {
      tile.style.cursor = 'pointer'
      tile.addEventListener('click', (e) => {
        e.preventDefault()
        this.options.onClick(this.photo, tile)
      })
    }

    this.element = tile
    return tile
  }

  /**
   * Setup lazy loading using Intersection Observer
   * @param {HTMLElement} container - Image container element
   */
  setupLazyLoading(container) {
    // Set up placeholder
    this.imageElement.src = this.createPlaceholder()
    
    // Create Intersection Observer
    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            this.isInView = true
            this.loadImage()
            this.intersectionObserver.unobserve(entry.target)
          }
        })
      },
      {
        root: null,
        rootMargin: '50px', // Start loading 50px before entering viewport
        threshold: 0.1
      }
    )

    this.intersectionObserver.observe(container)
  }

  /**
   * Create placeholder image
   * @returns {string} Data URL for placeholder
   */
  createPlaceholder() {
    const canvas = document.createElement('canvas')
    canvas.width = this.options.width
    canvas.height = this.options.height
    const ctx = canvas.getContext('2d')

    // Draw gradient placeholder
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
    gradient.addColorStop(0, '#f0f0f0')
    gradient.addColorStop(1, '#e0e0e0')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Add photo icon
    ctx.fillStyle = '#ccc'
    ctx.font = `${canvas.width / 4}px Arial`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('📷', canvas.width / 2, canvas.height / 2)

    return canvas.toDataURL('image/jpeg', 0.8)
  }

  /**
   * Load the actual image
   */
  loadImage() {
    if (this.isLoaded) return

    const img = new Image()
    
    img.onload = () => {
      this.handleImageLoad(img)
    }

    img.onerror = () => {
      this.handleImageError()
    }

    // Load image with proper error handling
    if (this.photo.thumbnailPath) {
      img.src = this.photo.thumbnailPath
    } else if (this.photo.filePath) {
      img.src = this.photo.filePath
    } else {
      this.handleImageError()
    }
  }

  /**
   * Handle successful image load
   * @param {HTMLImageElement} img - Loaded image
   */
  handleImageLoad(img) {
    this.isLoaded = true
    
    // Apply loaded image
    this.imageElement.src = img.src
    
    // Remove loading indicator
    const loadingIndicator = this.element?.querySelector('.photo-tile-loading')
    if (loadingIndicator) {
      loadingIndicator.style.opacity = '0'
      setTimeout(() => loadingIndicator.remove(), 300)
    }

    // Add loaded class for animations
    this.imageElement.classList.add('photo-tile-loaded')
    
    // Call load handler
    if (this.options.onLoad) {
      this.options.onLoad(this.photo, this.element)
    }
  }

  /**
   * Handle image load error
   */
  handleImageError() {
    // Set error placeholder
    this.imageElement.src = this.createErrorPlaceholder()
    this.imageElement.classList.add('photo-tile-error')

    // Remove loading indicator
    const loadingIndicator = this.element?.querySelector('.photo-tile-loading')
    if (loadingIndicator) {
      loadingIndicator.remove()
    }

    // Call error handler
    if (this.options.onError) {
      this.options.onError(this.photo, this.element)
    }

    console.warn(`Failed to load image: ${this.photo.filename}`)
  }

  /**
   * Create error placeholder
   * @returns {string} Data URL for error placeholder
   */
  createErrorPlaceholder() {
    const canvas = document.createElement('canvas')
    canvas.width = this.options.width
    canvas.height = this.options.height
    const ctx = canvas.getContext('2d')

    // Draw error background
    ctx.fillStyle = '#ffebee'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Add error icon
    ctx.fillStyle = '#f44336'
    ctx.font = `${canvas.width / 4}px Arial`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('❌', canvas.width / 2, canvas.height / 2)

    return canvas.toDataURL('image/jpeg', 0.8)
  }

  /**
   * Create loading indicator
   * @returns {HTMLElement} Loading indicator element
   */
  createLoadingIndicator() {
    const indicator = document.createElement('div')
    indicator.className = 'photo-tile-loading'
    indicator.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 30px;
      height: 30px;
      border: 3px solid #f3f3f3;
      border-top: 3px solid #3498db;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      transition: opacity 0.3s ease;
      z-index: 1;
    `

    // Add CSS animation if not already in document
    if (!document.querySelector('#photo-tile-animations')) {
      const style = document.createElement('style')
      style.id = 'photo-tile-animations'
      style.textContent = `
        @keyframes spin {
          0% { transform: translate(-50%, -50%) rotate(0deg); }
          100% { transform: translate(-50%, -50%) rotate(360deg); }
        }
        .photo-tile-image {
          transition: opacity 0.3s ease, transform 0.3s ease;
        }
        .photo-tile-loaded {
          opacity: 1;
        }
        .photo-tile:hover .photo-tile-image {
          transform: scale(1.05);
        }
        .photo-tile {
          position: relative;
          overflow: hidden;
          border-radius: 8px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .photo-tile:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 16px rgba(0,0,0,0.15);
        }
      `
      document.head.appendChild(style)
    }

    return indicator
  }

  /**
   * Create photo details element
   * @returns {HTMLElement} Details element
   */
  createDetailsElement() {
    const details = document.createElement('div')
    details.className = 'photo-tile-details'
    details.style.cssText = `
      padding: 8px;
      font-size: 12px;
      color: #666;
      background: rgba(255,255,255,0.9);
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      opacity: 0;
      transition: opacity 0.2s ease;
    `

    const filename = document.createElement('div')
    filename.className = 'photo-tile-filename'
    filename.textContent = this.photo.filename
    filename.style.cssText = `
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 500;
    `

    const meta = document.createElement('div')
    meta.className = 'photo-tile-meta'
    
    const metaParts = []
    if (this.photo.width && this.photo.height) {
      metaParts.push(`${this.photo.width}×${this.photo.height}`)
    }
    if (this.photo.fileSize) {
      const size = this.formatFileSize(this.photo.fileSize)
      metaParts.push(size)
    }
    if (this.photo.dateTaken) {
      metaParts.push(this.formatDate(this.photo.dateTaken))
    }
    
    meta.textContent = metaParts.join(' • ')
    meta.style.cssText = `
      font-size: 11px;
      color: #888;
      margin-top: 2px;
    `

    details.appendChild(filename)
    details.appendChild(meta)

    // Show details on hover
    this.element?.addEventListener('mouseenter', () => {
      details.style.opacity = '1'
    })
    
    this.element?.addEventListener('mouseleave', () => {
      details.style.opacity = '0'
    })

    return details
  }

  /**
   * Format file size for display
   * @param {number} bytes - File size in bytes
   * @returns {string} Formatted file size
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
   * Format date for display
   * @param {Date} date - Date to format
   * @returns {string} Formatted date
   */
  formatDate(date) {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  /**
   * Select the photo tile
   */
  select() {
    if (this.element) {
      this.element.classList.add('photo-tile-selected')
      this.element.setAttribute('aria-selected', 'true')
    }
  }

  /**
   * Deselect the photo tile
   */
  deselect() {
    if (this.element) {
      this.element.classList.remove('photo-tile-selected')
      this.element.setAttribute('aria-selected', 'false')
    }
  }

  /**
   * Check if tile is selected
   * @returns {boolean} Whether tile is selected
   */
  isSelected() {
    return this.element?.classList.contains('photo-tile-selected') || false
  }

  /**
   * Update photo data
   * @param {Object} photo - Updated photo data
   */
  updatePhoto(photo) {
    this.photo = photo
    
    if (this.imageElement && this.isLoaded) {
      // Update image if thumbnail changed
      if (photo.thumbnailPath && this.imageElement.src !== photo.thumbnailPath) {
        this.imageElement.src = photo.thumbnailPath
      }
    }
  }

  /**
   * Destroy the photo tile and clean up resources
   */
  destroy() {
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect()
      this.intersectionObserver = null
    }

    if (this.element) {
      this.element.remove()
      this.element = null
    }

    this.imageElement = null
    this.isLoaded = false
    this.isInView = false
  }
}

export default PhotoTile