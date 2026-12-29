import { describe, expect, it } from 'vitest'
import { validateHttpUrl } from './validation'

describe('validateHttpUrl', () => {
  it.each(['https://example.com/path', 'http://example.org'])(
    'accepts HTTP URLs: %s',
    (value) => {
      expect(validateHttpUrl(value)).toBeNull()
    },
  )

  it.each(['', 'not a URL', 'ftp://example.com', 'https://localhost'])(
    'rejects unsupported or invalid URLs: %s',
    (value) => {
      expect(validateHttpUrl(value)).toBeTruthy()
    },
  )
})
