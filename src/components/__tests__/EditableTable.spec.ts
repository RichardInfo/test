import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import EditableTable from '../../EditableTable.vue'

describe('EditableTable.vue', () => {
  // Test 1: Basic Mount Test
  it('mounts correctly with minimum required props', () => {
    const wrapper = mount(EditableTable, {
      props: {
        modelValue: [],
        columns: {
          col1: { label: 'Test Column', type: 'text', modifiable: true }
        }
      }
    })
    expect(wrapper.exists()).toBe(true)
  })

  // Test 2: Caption Renders Correctly
  it('renders the caption when provided', () => {
    const captionText = 'My Test Table'
    const wrapper = mount(EditableTable, {
      props: {
        modelValue: [],
        columns: {
          col1: { label: 'Test Column', type: 'text', modifiable: true }
        },
        caption: captionText
      }
    })
    // Check if the caption element exists and contains the text
    const captionElement = wrapper.find('caption')
    expect(captionElement.exists()).toBe(true)
    expect(captionElement.text()).toBe(captionText)
  })
})
