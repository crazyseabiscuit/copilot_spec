# Research Findings: Photo Albums Organization

This document contains research decisions and rationale for the photo album organization application technical implementation.

## Database Technology Decision

### Decision: IndexedDB with wa-sqlite fallback

**Rationale**: 
- **Universal browser support** including Safari where wa-sqlite has limited support
- **Native performance** with no additional compilation overhead
- **Large storage capacity** (GBs available in modern browsers)
- **Mature API** with excellent documentation and community support

**Implementation**: Primary IndexedDB for metadata, with wa-sqlite detection for enhanced SQL capabilities in supported browsers.

**Alternatives considered**:
- **sql.js**: Rejected due to large bundle size (~1.5MB) and memory-intensive nature
- **wa-sqlite only**: Rejected due to limited Safari support and OPFS requirements

## Drag and Drop Implementation

### Decision: SortableJS library

**Rationale**:
- **Perfect balance** of minimal dependencies (6KB gzipped) and maximum functionality
- **Excellent performance** optimized for large datasets (100+ albums)
- **Full touch support** works seamlessly on all devices
- **Built-in accessibility** meets WCAG requirements out of the box
- **Vite integration** modern ESM support with tree-shaking

**Implementation**: `import Sortable from 'sortablejs'` with custom event handlers for album reordering.

**Alternatives considered**:
- **Native HTML5 Drag API**: Rejected due to limited touch support and accessibility requirements
- **Custom implementation**: Rejected due to development time (2-3 weeks) for robust touch and accessibility features

## Photo Metadata Extraction

### Decision: exifr library

**Rationale**:
- **Modern Promise-based API** fits well with async/await patterns
- **Lightweight** (8KB minified) compared to alternatives
- **Excellent performance** optimized for batch processing
- **Comprehensive format support** EXIF + IPTC + XMP
- **Actively maintained** with regular updates

**Implementation**: Batch processing with 3-5 files at a time to prevent UI blocking, with comprehensive fallback date extraction.

**Fallback Strategy**:
1. EXIF DateTimeOriginal (most reliable)
2. EXIF CreateDate 
3. EXIF ModifyDate
4. File system lastModified date
5. Filename pattern matching
6. Manual user assignment

**Alternatives considered**:
- **exif-js**: Rejected due to larger size (50KB) and legacy API
- **piexif.js**: Rejected due to less active maintenance

## Image Display and Performance

### Decision: CSS Grid + Intersection Observer + Virtual Scrolling

**Rationale**:
- **CSS Grid**: Perfect 2D layout control for photo galleries with responsive auto-fill columns
- **Intersection Observer**: Native browser API for efficient lazy loading without manual scroll calculations
- **Virtual Scrolling**: Essential for handling 500+ photos in single album without memory issues

**Implementation**:
- `grid-template-columns: repeat(auto-fill, minmax(200px, 1fr))` for responsive layout
- Intersection Observer with 50px root margin for proactive loading
- Virtual scrolling rendering only visible + buffer items

**Performance Optimizations**:
- Progressive JPEG loading with blur-to-clear transitions
- Web Workers for thumbnail generation
- Image memory pooling and object pooling
- Debounced resize handlers

## File Access Strategy

### Decision: File API with Drag & Drop + File Input fallback

**Rationale**:
- **Browser security restrictions** prevent automatic directory scanning
- **User consent required** for all file access due to sandboxed environment
- **Drag & Drop** provides superior UX for batch operations
- **File Input** ensures universal compatibility

**Implementation**: Primary drag-and-drop zone with traditional file input as accessibility fallback.

**Limitations**: Users must manually select files - automatic directory scanning impossible due to browser security.

## Testing Strategy

### Decision: Vitest + Playwright

**Rationale**:
- **Vitest**: Fast unit testing with excellent Vite integration
- **Playwright**: Reliable end-to-end testing with cross-browser support
- **Native testing**: No framework-specific testing libraries required

## Performance Targets

### Achievable Performance Based on Research:

- **Album view loading**: <1 second (virtual scrolling + lazy loading)
- **Main page display**: <2 seconds (efficient database queries)
- **Search results**: <500ms (IndexedDB indexes)
- **Photo tile interaction**: <50ms (CSS Grid + hardware acceleration)

**Memory Management**:
- Virtual scrolling limits DOM nodes to 100-200 visible items
- Image pooling prevents garbage collection pressure
- Progressive loading reduces initial memory footprint

## Constitution Compliance Verification

### Code Quality Excellence ✅
- Modular component architecture with clear separation of concerns
- Comprehensive documentation planned for all APIs
- ESLint configuration for consistent formatting

### Test-Driven Development ✅
- Vitest for unit tests with 80% coverage requirement
- Playwright for integration and E2E tests
- Test structure designed for Red-Green-Refactor cycle

### User Experience Consistency ✅
- CSS Grid ensures consistent responsive layouts
- ARIA attributes via SortableJS for accessibility
- Progressive enhancement for different device capabilities

### Performance Requirements ✅
- All targets exceed constitution benchmarks (<200ms API, <3s page load)
- Native browser APIs leveraged for optimal performance
- Lazy loading and virtual scrolling prevent performance degradation

## Security Considerations

- **File validation** for image types and sizes (100MB limit per file)
- **Content Security Policy** for preventing XSS attacks
- **Origin-private storage** ensures data isolation
- **No external uploads** eliminates server-side security risks