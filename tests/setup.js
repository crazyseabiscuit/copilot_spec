// Vitest setup file
import { beforeAll, afterEach, afterAll } from 'vitest'

// Global test setup
beforeAll(() => {
  // Setup test environment
})

// Cleanup after each test
afterEach(() => {
  // Clean up DOM
  document.body.innerHTML = ''
  // Clean up IndexedDB
  if (indexedDB.databases) {
    indexedDB.databases().then(databases => {
      databases.forEach(db => {
        indexedDB.deleteDatabase(db.name)
      })
    })
  }
})

// Global cleanup
afterAll(() => {
  // Final cleanup
})