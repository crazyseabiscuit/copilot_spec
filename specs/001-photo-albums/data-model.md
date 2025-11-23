# Data Model: Photo Albums Organization

## Entity Definitions

### Photo Entity

**Purpose**: Represents an individual image file with associated metadata

**Fields**:
- `id`: String (UUID) - Unique identifier
- `filename`: String - Original filename
- `filePath`: String - Local file path reference
- `fileSize`: Number - File size in bytes
- `mimeType`: String - Image MIME type (image/jpeg, image/png, etc.)
- `dateTaken`: Date - When photo was captured (from EXIF or file metadata)
- `dateAdded`: Date - When photo was added to system
- `dateModified`: Date - Last modification timestamp
- `width`: Number - Image width in pixels
- `height`: Number - Image height in pixels
- `orientation`: Number - EXIF orientation value (1-8)
- `thumbnailPath`: String - Reference to generated thumbnail
- `metadata`: Object - Complete EXIF/IPTC metadata
- `hash`: String - SHA-256 hash for duplicate detection

**Validation Rules**:
- `id` must be unique UUID
- `filename` cannot be empty
- `fileSize` must be positive number
- `mimeType` must be valid image type
- `hash` must be unique across all photos

### Album Entity

**Purpose**: Represents a collection of photos grouped by date range

**Fields**:
- `id`: String (UUID) - Unique identifier
- `name`: String - Album display name (auto-generated from date)
- `description`: String (optional) - User-provided description
- `dateStart`: Date - Start date of album range
- `dateEnd`: Date - End date of album range
- `coverPhotoId`: String (optional) - Reference to cover photo
- `photoCount`: Number - Number of photos in album
- `createdBy`: String - "auto" or "manual"
- `dateCreated`: Date - Album creation timestamp
- `dateModified`: Date - Last modification timestamp
- `sortOrder`: Number - Custom sort order for manual arrangement

**Validation Rules**:
- `id` must be unique UUID
- `name` cannot be empty
- `dateStart` cannot be after `dateEnd`
- `sortOrder` must be non-negative integer
- `photoCount` must match actual photo count

### AlbumPhoto Entity (Junction Table)

**Purpose**: Links photos to albums with metadata

**Fields**:
- `albumId`: String (UUID) - Reference to album
- `photoId`: String (UUID) - Reference to photo
- `dateAdded`: Date - When photo was added to album
- `addedBy`: String - "auto" or "manual"

**Validation Rules**:
- Composite key on (`albumId`, `photoId`)
- Both `albumId` and `photoId` must reference existing entities

### UserPreferences Entity

**Purpose**: Stores application settings and user preferences

**Fields**:
- `id`: String - Always "preferences"
- `theme`: String - "light", "dark", "auto"
- `thumbnailSize`: Number - Thumbnail size in pixels (150-400)
- `autoAlbumCreation`: Boolean - Enable automatic album creation
- `dateGrouping`: String - "daily", "weekly", "monthly"
- `defaultView`: String - "albums", "photos"
- `lastModified`: Date - Preferences update timestamp

## Entity Relationships

### Album → Photo (Many-to-Many)
```mermaid
erDiagram
    Album ||--o{ AlbumPhoto : has
    Photo ||--o{ AlbumPhoto : belongs_to
    AlbumPhoto }o--|| Album : references
    AlbumPhoto }o--|| Photo : references
```

**Relationship Rules**:
- Albums can contain 0 to unlimited photos
- Photos can belong to 0 to unlimited albums
- Junction table tracks when photo was added to album
- Automatic albums created by date, manual albums created by user

### Album → Cover Photo (One-to-Many, Optional)
```mermaid
erDiagram
    Album ||--o| Photo : cover_photo
```

**Relationship Rules**:
- Album can have 0 or 1 cover photo
- Cover photo must belong to the album
- Default to first photo added if no cover specified

## Database Schema (IndexedDB)

### Object Stores

```javascript
// Database: PhotoAlbumDB
// Version: 1

// Photos store
const photosStore = {
  name: 'photos',
  keyPath: 'id',
  indexes: [
    { name: 'by-dateTaken', keyPath: 'dateTaken' },
    { name: 'by-dateAdded', keyPath: 'dateAdded' },
    { name: 'by-hash', keyPath: 'hash', unique: true },
    { name: 'by-filename', keyPath: 'filename' }
  ]
};

// Albums store
const albumsStore = {
  name: 'albums',
  keyPath: 'id',
  indexes: [
    { name: 'by-sortOrder', keyPath: 'sortOrder' },
    { name: 'by-dateCreated', keyPath: 'dateCreated' },
    { name: 'by-dateRange', keyPath: ['dateStart', 'dateEnd'] }
  ]
};

// AlbumPhotos junction store
const albumPhotosStore = {
  name: 'albumPhotos',
  keyPath: ['albumId', 'photoId'],
  indexes: [
    { name: 'by-album', keyPath: 'albumId' },
    { name: 'by-photo', keyPath: 'photoId' },
    { name: 'by-dateAdded', keyPath: 'dateAdded' }
  ]
};

// Preferences store
const preferencesStore = {
  name: 'preferences',
  keyPath: 'id'
};
```

## State Transitions

### Photo Lifecycle
```mermaid
stateDiagram-v2
    [*] --> Processing: File selected
    Processing --> Analyzing: Valid file
    Processing --> Error: Invalid file
    Analyzing --> Thumbnailing: Metadata extracted
    Analyzing --> Error: Analysis failed
    Thumbnailing --> Storing: Thumbnail created
    Thumbnailing --> Error: Thumbnail failed
    Storing --> Indexed: Database saved
    Storing --> Error: Save failed
    Indexed --> Ready: Success
    Error --> Processing: Retry allowed
    Ready --> [*]
```

### Album Lifecycle
```mermaid
stateDiagram-v2
    [*] --> Creating: Auto/manual trigger
    Creating --> Active: Photos added
    Creating --> Empty: No photos
    Active --> Modified: Photos added/removed
    Active --> Deleted: User deletion
    Empty --> Creating: Photos added
    Empty --> Deleted: User deletion
    Modified --> Active: Changes saved
    Deleted --> [*]
```

## Data Access Patterns

### Common Query Patterns

1. **Get all albums with photo counts**
```javascript
// Index: by-sortOrder
albums.getAll().then(albums => {
  return Promise.all(albums.map(album => 
    getPhotoCountForAlbum(album.id)
  ));
});
```

2. **Get photos for album sorted by dateTaken**
```javascript
// Index: by-album → by-dateTaken
albumPhotos.index('by-album').getAll(albumId).then(relations => {
  const photoIds = relations.map(r => r.photoId);
  return photos.getAll(photoIds).sort((a, b) => 
    new Date(a.dateTaken) - new Date(b.dateTaken)
  );
});
```

3. **Search photos by filename or metadata**
```javascript
// Full-text search implementation
photos.getAll().then(photos => {
  return photos.filter(photo => 
    photo.filename.toLowerCase().includes(query.toLowerCase()) ||
    JSON.stringify(photo.metadata).toLowerCase().includes(query.toLowerCase())
  );
});
```

4. **Get or create album for date**
```javascript
// Index: by-dateRange
function getOrCreateAlbumForDate(date) {
  const dateStart = startOfDay(date);
  const dateEnd = endOfDay(date);
  
  return albums.index('by-dateRange').getAll(
    IDBKeyRange.bound([dateStart, dateStart], [dateEnd, dateEnd])
  ).then(results => {
    return results.length > 0 ? results[0] : createAlbumForDate(date);
  });
}
```

## Performance Considerations

### Indexing Strategy
- **Primary queries**: Album listing, photo retrieval, search
- **Composite indexes**: Date ranges + album membership
- **Unique constraints**: Photo hash for duplicate detection

### Memory Management
- **Lazy loading**: Load metadata only when needed
- **Batching**: Process photos in groups of 5-10
- **Caching**: Cache frequently accessed albums in memory
- **Pagination**: Limit results to 100 items per page

### Storage Optimization
- **Thumbnails**: Store as compressed JPEG (quality 80%)
- **Metadata**: Store only essential fields, full EXIF in separate object
- **Compression**: Use IndexedDB's built-in compression where available

## Data Integrity

### Constraints
- **Photo hash uniqueness**: Prevent duplicate files
- **Album date range validity**: Start date cannot be after end date
- **Junction table consistency**: Photo must exist before adding to album

### Validation Rules
- **File type validation**: Only accept image MIME types
- **File size limits**: Maximum 100MB per photo
- **Date validation**: Ensure dates are within reasonable ranges
- **Name sanitization**: Prevent XSS in album names and descriptions