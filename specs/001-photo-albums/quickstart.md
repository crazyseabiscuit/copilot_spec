# Quickstart Guide: Photo Albums Organization

## Overview

This guide provides step-by-step instructions for setting up and running the photo album organization application. The application is built with Vite, vanilla HTML/CSS/JavaScript, and uses IndexedDB for local storage.

## Prerequisites

### System Requirements
- **Browser**: Chrome 86+, Firefox 111+, Safari 14+, Edge 86+
- **JavaScript**: ES2022 support required
- **Storage**: At least 1GB available browser storage
- **Memory**: 4GB+ RAM recommended for large photo collections

### Development Tools
- **Node.js**: Version 18.0 or higher
- **npm**: Version 8.0 or higher (or yarn 1.22+)
- **Git**: For version control

## Installation

### 1. Clone and Setup
```bash
# Clone the repository
git clone <repository-url>
cd hr_graph

# Switch to the feature branch
git checkout 001-photo-albums

# Install dependencies
npm install

# or with yarn
yarn install
```

### 2. Development Server
```bash
# Start development server
npm run dev

# or with yarn
yarn dev

# Application will be available at http://localhost:5173
```

### 3. Build for Production
```bash
# Build optimized version
npm run build

# or with yarn
yarn build

# Preview production build
npm run preview

# or with yarn
yarn preview
```

## First-Time Setup

### 1. Grant File Access
When you first use the application, you'll need to grant permission to access your photo files:

1. Click the "Select Photos" button or drag files into the drop zone
2. Choose photo files from your computer
3. Grant permission when prompted by the browser

### 2. Initial Photo Import
1. **Drag and Drop**: Drag photo files/folders onto the main drop zone
2. **File Selection**: Click "Select Photos" to use the file picker
3. **Batch Processing**: Select multiple files (Ctrl/Cmd + click)

### 3. Automatic Album Creation
Photos will be automatically organized into albums based on their creation dates:
- **Daily albums**: Groups photos by specific dates
- **Smart naming**: Albums named like "Monday, January 15, 2024"
- **Duplicate detection**: Identical files are skipped

## Basic Usage

### Adding Photos

#### Method 1: Drag and Drop (Recommended)
```text
1. Open the application
2. Drag photo files from your computer onto the drop zone
3. Wait for processing (metadata extraction, thumbnail generation)
4. Photos will appear in date-based albums
```

#### Method 2: File Selection
```text
1. Click "Select Photos" button
2. Navigate to your photo folder
3. Select multiple photos using Ctrl/Cmd + click
4. Click "Open" to begin processing
```

### Managing Albums

#### Viewing Albums
- **Main Page**: Shows all albums sorted by date (newest first)
- **Album Grid**: Each album shows cover photo, date range, and photo count
- **Album Details**: Click any album to view all photos inside

#### Reorganizing Albums
```text
1. Go to main albums page
2. Click and hold any album
3. Drag to new position
4. Release to drop
5. New order is automatically saved
```

#### Creating Manual Albums
```text
1. Select photos from any album
2. Click "Create Album" button
3. Enter album name and description
4. Photos are added to new manual album
```

### Working with Photos

#### Viewing Photos
- **Tile View**: Photos displayed in responsive grid layout
- **Lazy Loading**: Photos load as you scroll for better performance
- **Full Screen**: Click any photo to view full size

#### Searching Photos
```text
1. Use search bar at top of page
2. Type filename, date, or metadata keywords
3. Results appear instantly as you type
4. Click any result to view photo
```

#### Photo Details
- **Metadata Panel**: Shows EXIF data (camera, settings, GPS if available)
- **File Info**: Displays size, dimensions, format
- **Albums**: Lists all albums containing this photo

## Advanced Features

### Keyboard Shortcuts
| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + F` | Focus search bar |
| `Escape` | Close modal dialogs |
| `←/→` | Navigate between photos in album view |
| `↑/↓` | Navigate between albums |
| `Space` | Select/deselect photos in grid view |
| `Delete` | Remove selected photos from current album |

### Date-Based Organization
The application automatically groups photos by date using this hierarchy:
1. **EXIF DateTaken**: Most accurate photo capture date
2. **EXIF CreateDate**: Camera metadata timestamp
3. **EXIF ModifyDate**: Last modification date
4. **File Modified Date**: File system timestamp
5. **Filename Parsing**: Extracts dates from common naming patterns

### Performance Optimization
- **Virtual Scrolling**: Handles large albums (500+ photos) efficiently
- **Thumbnail Caching**: Stores generated thumbnails for fast loading
- **Lazy Loading**: Only loads visible photos to save memory
- **Batch Processing**: Processes multiple files simultaneously

### Storage Management
- **Local Storage**: All data stored locally in your browser
- **No Cloud Upload**: Photos never leave your computer
- **Storage Limits**: Dependent on browser settings (typically 1-10GB)
- **Data Persistence**: Photos and albums persist between sessions

## Configuration

### Application Settings
Access settings via the gear icon (⚙️) in the top-right corner:

#### Appearance
- **Theme**: Light, Dark, or Auto (based on system preference)
- **Thumbnail Size**: 150px to 400px (default: 250px)
- **Album View**: Grid or list layout

#### Organization
- **Auto Album Creation**: Enable/disable automatic album generation
- **Date Grouping**: Daily, Weekly, or Monthly grouping
- **Duplicate Handling**: Skip, replace, or keep duplicates

#### Performance
- **Batch Size**: Number of photos processed simultaneously (3-10)
- **Memory Limit**: Maximum memory usage for photo caching
- **Preloading**: Number of photos to preload ahead of viewport

### File Type Support
**Supported Formats**: JPEG, PNG, WebP, GIF, BMP
**Maximum File Size**: 100MB per photo
**Metadata Support**: EXIF 2.2, IPTC, XMP

## Troubleshooting

### Common Issues

#### Photos Not Loading
```text
Problem: Photos appear as broken images or don't load

Solution:
1. Check file format is supported
2. Verify file size is under 100MB limit
3. Refresh the page and try again
4. Check browser console for error messages
```

#### Slow Performance
```text
Problem: Application is slow with many photos

Solution:
1. Reduce thumbnail size in settings
2. Close other browser tabs to free memory
3. Enable performance optimizations in settings
4. Consider creating smaller albums (1000 photos max)
```

#### Storage Full
```text
Problem: Cannot add more photos due to storage limits

Solution:
1. Clear browser cache and data for unused sites
2. Increase browser storage quota in settings
3. Remove old or unwanted photos/albums
4. Export and delete large photos if needed
```

#### Drag and Drop Not Working
```text
Problem: Cannot drag photos into application

Solution:
1. Ensure you're using a supported browser
2. Try the file selection method instead
3. Check browser security settings
4. Restart the browser and try again
```

### Browser Compatibility

| Browser | Version | Status | Notes |
|---------|---------|--------|-------|
| Chrome | 86+ | ✅ Full Support | Recommended |
| Firefox | 111+ | ✅ Full Support | Good performance |
| Safari | 14+ | ⚠️ Limited | Some features may be slower |
| Edge | 86+ | ✅ Full Support | Chrome-based |

### Getting Help
- **Console Errors**: Press F12 to view browser console for detailed error messages
- **Performance Monitor**: Use browser dev tools to monitor memory and CPU usage
- **Storage Inspector**: View IndexedDB contents in browser dev tools

## Data Management

### Backup and Export
```text
Currently in development:
- Export photo metadata as JSON
- Export album structure
- Backup to external storage
- Import from previous backups
```

### Data Privacy
- **Local-Only**: All data stored locally, no cloud uploads
- **No Tracking**: No analytics or telemetry data collected
- **Secure**: Browser sandbox protects your files
- **Portable**: Data can be exported and moved between browsers

## Development Notes

### Project Structure
```
src/
├── components/          # UI components
├── services/           # Business logic
├── utils/              # Helper functions
├── styles/             # CSS stylesheets
└── data/               # Database schema and migrations

tests/
├── unit/               # Unit tests
├── integration/        # Integration tests
└── e2e/                # End-to-end tests
```

### Key Technologies
- **Vite**: Build tool and development server
- **IndexedDB**: Local database for metadata
- **SortableJS**: Drag and drop functionality
- **exifr**: Photo metadata extraction
- **Vitest**: Unit testing framework
- **Playwright**: End-to-end testing

### Performance Targets
- **Album Loading**: <2 seconds
- **Photo Search**: <1 second
- **Drag Response**: <100ms
- **Memory Usage**: <500MB

For more detailed technical information, see the [API Contracts](contracts/api.md) and [Data Model](data-model.md) documents.