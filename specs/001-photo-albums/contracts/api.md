# API Contracts: Photo Albums Organization

## Overview

This document defines the internal API contracts for the photo album organization application. Since this is a local-first application with no server components, these contracts define the service interfaces and data transfer objects used within the application.

## Core Service Interfaces

### DatabaseService

**Purpose**: Handles all IndexedDB operations and data persistence

```typescript
interface DatabaseService {
  // Initialization
  init(): Promise<void>;
  
  // Photo operations
  addPhoto(photo: Photo): Promise<string>;
  getPhoto(id: string): Promise<Photo | null>;
  getAllPhotos(): Promise<Photo[]>;
  updatePhoto(id: string, updates: Partial<Photo>): Promise<void>;
  deletePhoto(id: string): Promise<void>;
  getPhotosByDateRange(start: Date, end: Date): Promise<Photo[]>;
  searchPhotos(query: string): Promise<Photo[]>;
  getPhotoByHash(hash: string): Promise<Photo | null>;
  
  // Album operations
  createAlbum(album: CreateAlbumRequest): Promise<Album>;
  getAlbum(id: string): Promise<Album | null>;
  getAllAlbums(): Promise<Album[]>;
  updateAlbum(id: string, updates: Partial<Album>): Promise<void>;
  deleteAlbum(id: string): Promise<void>;
  updateAlbumOrder(albumIds: string[]): Promise<void>;
  
  // Album-Photo relationships
  addPhotoToAlbum(albumId: string, photoId: string, source: 'auto' | 'manual'): Promise<void>;
  removePhotoFromAlbum(albumId: string, photoId: string): Promise<void>;
  getAlbumPhotos(albumId: string): Promise<Photo[]>;
  getPhotoAlbums(photoId: string): Promise<Album[]>;
  
  // Preferences
  getPreferences(): Promise<UserPreferences>;
  updatePreferences(preferences: Partial<UserPreferences>): Promise<void>;
}
```

### FileService

**Purpose**: Handles file operations, metadata extraction, and thumbnail generation

```typescript
interface FileService {
  // File processing
  processFiles(files: File[]): Promise<ProcessedFile[]>;
  validateImageFile(file: File): Promise<boolean>;
  extractMetadata(file: File): Promise<PhotoMetadata>;
  generateThumbnail(file: File, maxWidth?: number, maxHeight?: number): Promise<Blob>;
  
  // File operations
  readFileAsArrayBuffer(file: File): Promise<ArrayBuffer>;
  readFileAsDataURL(file: File): Promise<string>;
  calculateFileHash(file: File): Promise<string>;
  
  // Image utilities
  getImageDimensions(file: File): Promise<{width: number, height: number}>;
  getImageOrientation(metadata: PhotoMetadata): number;
  formatDateFromMetadata(metadata: PhotoMetadata): Date | null;
}
```

### AlbumService

**Purpose**: Handles album creation, management, and auto-organization

```typescript
interface AlbumService {
  // Auto-organization
  createAlbumsFromPhotos(photos: Photo[]): Promise<Album[]>;
  getOrCreateAlbumForDate(date: Date): Promise<Album>;
  groupPhotosByDate(photos: Photo[]): Promise<PhotoGroup[]>;
  
  // Album management
  setAlbumCover(albumId: string, photoId: string): Promise<void>;
  autoGenerateAlbumCovers(): Promise<void>;
  mergeAlbums(sourceIds: string[], targetId: string): Promise<void>;
  
  // Album operations
  createManualAlbum(request: CreateManualAlbumRequest): Promise<Album>;
  addPhotosToManualAlbum(albumId: string, photoIds: string[]): Promise<void>;
  removePhotosFromManualAlbum(albumId: string, photoIds: string[]): Promise<void>;
}
```

### SearchService

**Purpose**: Handles search functionality across photos and albums

```typescript
interface SearchService {
  // Photo search
  searchPhotos(query: SearchQuery): Promise<SearchResult<Photo>>;
  searchByFilename(query: string): Promise<Photo[]>;
  searchByDateRange(start: Date, end: Date): Promise<Photo[]>;
  searchByMetadata(filters: MetadataFilters): Promise<Photo[]>;
  
  // Album search
  searchAlbums(query: string): Promise<Album[]>;
  
  // Advanced search
  advancedSearch(criteria: AdvancedSearchCriteria): Promise<SearchResult<Photo>>;
  getSearchSuggestions(query: string): Promise<string[]>;
}
```

## Data Transfer Objects

### Photo Entity

```typescript
interface Photo {
  id: string;
  filename: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  dateTaken: Date | null;
  dateAdded: Date;
  dateModified: Date;
  width: number;
  height: number;
  orientation: number;
  thumbnailPath: string | null;
  metadata: PhotoMetadata;
  hash: string;
}

interface PhotoMetadata {
  exif?: {
    DateTimeOriginal?: Date;
    CreateDate?: Date;
    ModifyDate?: Date;
    Make?: string;
    Model?: string;
    GPSLatitude?: number;
    GPSLongitude?: number;
    FNumber?: number;
    ExposureTime?: number;
    ISO?: number;
    FocalLength?: number;
    Flash?: number;
  };
  iptc?: {
    Caption?: string;
    Keywords?: string[];
    Copyright?: string;
    Byline?: string;
  };
  xmp?: {
    Title?: string;
    Description?: string;
    Subject?: string[];
    Rating?: number;
  };
}
```

### Album Entity

```typescript
interface Album {
  id: string;
  name: string;
  description?: string;
  dateStart: Date;
  dateEnd: Date;
  coverPhotoId?: string;
  photoCount: number;
  createdBy: 'auto' | 'manual';
  dateCreated: Date;
  dateModified: Date;
  sortOrder: number;
}

interface CreateAlbumRequest {
  name: string;
  description?: string;
  dateStart: Date;
  dateEnd: Date;
  createdBy: 'auto' | 'manual';
}

interface CreateManualAlbumRequest {
  name: string;
  description?: string;
  photoIds: string[];
}
```

### User Preferences

```typescript
interface UserPreferences {
  id: string;
  theme: 'light' | 'dark' | 'auto';
  thumbnailSize: number; // 150-400 pixels
  autoAlbumCreation: boolean;
  dateGrouping: 'daily' | 'weekly' | 'monthly';
  defaultView: 'albums' | 'photos';
  lastModified: Date;
}
```

### Search and Filtering

```typescript
interface SearchQuery {
  text?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  filters?: {
    mimeTypes?: string[];
    sizeRange?: {
      min?: number;
      max?: number;
    };
    albums?: string[];
    hasGPS?: boolean;
  };
  sortBy?: 'dateTaken' | 'dateAdded' | 'filename' | 'fileSize';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

interface SearchResult<T> {
  items: T[];
  total: number;
  hasMore: boolean;
  nextOffset?: number;
}

interface MetadataFilters {
  make?: string;
  model?: string;
  isoRange?: { min?: number; max?: number };
  focalLengthRange?: { min?: number; max?: number };
  flash?: boolean;
  hasGPS?: boolean;
}

interface AdvancedSearchCriteria extends SearchQuery {
  includesPeople?: boolean;
  excludesPeople?: boolean;
  rating?: number;
  tags?: string[];
}
```

### File Processing

```typescript
interface ProcessedFile {
  file: File;
  photo: Photo;
  thumbnail: Blob;
  success: boolean;
  error?: string;
}

interface PhotoGroup {
  date: Date;
  photos: Photo[];
  album?: Album;
}
```

## Event System

### Event Types

```typescript
interface AlbumReorderEvent {
  type: 'album-reorder';
  detail: {
    oldIndex: number;
    newIndex: number;
    albumId: string;
  };
}

interface PhotosAddedEvent {
  type: 'photos-added';
  detail: {
    photoIds: string[];
    albumIds: string[];
  };
}

interface AlbumUpdatedEvent {
  type: 'album-updated';
  detail: {
    albumId: string;
    changes: Partial<Album>;
  };
}

interface PhotoUpdatedEvent {
  type: 'photo-updated';
  detail: {
    photoId: string;
    changes: Partial<Photo>;
  };
}

interface SearchPerformedEvent {
  type: 'search-performed';
  detail: {
    query: SearchQuery;
    resultCount: number;
  };
}
```

### Event Bus Interface

```typescript
interface EventBus {
  on<T>(eventType: string, handler: (event: T) => void): void;
  off<T>(eventType: string, handler: (event: T) => void): void;
  emit<T>(eventType: string, event: T): void;
}
```

## Error Handling

### Error Types

```typescript
enum ErrorCode {
  FILE_TOO_LARGE = 'FILE_TOO_LARGE',
  INVALID_FILE_TYPE = 'INVALID_FILE_TYPE',
  CORRUPTED_FILE = 'CORRUPTED_FILE',
  DUPLICATE_PHOTO = 'DUPLICATE_PHOTO',
  ALBUM_NOT_FOUND = 'ALBUM_NOT_FOUND',
  PHOTO_NOT_FOUND = 'PHOTO_NOT_FOUND',
  STORAGE_QUOTA_EXCEEDED = 'STORAGE_QUOTA_EXCEEDED',
  DATABASE_ERROR = 'DATABASE_ERROR',
  NETWORK_ERROR = 'NETWORK_ERROR',
  PERMISSION_DENIED = 'PERMISSION_DENIED'
}

interface AppError {
  code: ErrorCode;
  message: string;
  details?: any;
  timestamp: Date;
}
```

### Service Response Wrapper

```typescript
interface ServiceResponse<T> {
  success: boolean;
  data?: T;
  error?: AppError;
  timestamp: Date;
}
```

## Configuration

### Application Configuration

```typescript
interface AppConfig {
  // Database
  databaseName: string;
  databaseVersion: number;
  
  // File handling
  maxFileSize: number; // bytes
  supportedMimeTypes: string[];
  thumbnailSize: {
    width: number;
    height: number;
    quality: number; // 0-1
  };
  
  // Performance
  batchSize: number; // for processing files
  virtualScrolling: {
    bufferSize: number;
    itemHeight: number;
  };
  
  // Search
  searchDebounceMs: number;
  maxSearchResults: number;
  
  // UI
  theme: {
    light: ThemeConfig;
    dark: ThemeConfig;
  };
}

interface ThemeConfig {
  primary: string;
  secondary: string;
  background: string;
  surface: string;
  text: string;
  border: string;
}
```

## Performance Contracts

### Service Level Agreements

1. **Database Operations**
   - Single photo retrieval: <50ms
   - Album listing (up to 100 albums): <200ms
   - Photo search (10,000 photos): <500ms

2. **File Processing**
   - Metadata extraction per photo: <200ms
   - Thumbnail generation per photo: <300ms
   - Batch processing (50 photos): <30 seconds

3. **UI Interactions**
   - Album drag-drop response: <100ms
   - Photo tile hover: <50ms
   - Search query response: <300ms

4. **Memory Management**
   - Maximum memory usage: <500MB
   - DOM nodes in view: <200
   - Cached thumbnails: <100MB

### Monitoring Points

```typescript
interface PerformanceMetrics {
  operation: string;
  duration: number;
  memoryUsed?: number;
  itemCount?: number;
  timestamp: Date;
}

interface PerformanceMonitor {
  startOperation(operation: string): void;
  endOperation(operation: string, metrics?: Partial<PerformanceMetrics>): void;
  getMetrics(): PerformanceMetrics[];
  clearMetrics(): void;
}
```