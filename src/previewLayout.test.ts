import {expect, test} from 'vitest'

import {getPreviewLayout} from './previewLayout'

test('shows up to three items as normal rows, then compact', () => {
  expect([1, 2, 3].map(getPreviewLayout)).toEqual(['default', 'default', 'default'])
  expect([4, 5, 25].map(getPreviewLayout)).toEqual(['compact', 'compact', 'compact'])
})
