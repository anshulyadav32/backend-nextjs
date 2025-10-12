import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, jest, beforeEach } from '@jest/globals'
import '@testing-library/jest-dom'

// Mock component for testing
const Button = ({ onClick, children, disabled = false }: { 
  onClick: () => void
  children: React.ReactNode
  disabled?: boolean 
}) => (
  <button onClick={onClick} disabled={disabled} data-testid="test-button">
    {children}
  </button>
)

const Input = ({ value, onChange, placeholder }: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) => (
  <input
    data-testid="test-input"
    value={value}
    onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder}
  />
)

describe('Component Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Button Component', () => {
    it('renders button with children', () => {
      const mockOnClick = jest.fn()
      render(<Button onClick={mockOnClick}>Click me</Button>)
      
      expect(screen.getByTestId('test-button')).toBeInTheDocument()
      expect(screen.getByText('Click me')).toBeInTheDocument()
    })

    it('calls onClick when clicked', () => {
      const mockOnClick = jest.fn()
      render(<Button onClick={mockOnClick}>Click me</Button>)
      
      fireEvent.click(screen.getByTestId('test-button'))
      expect(mockOnClick).toHaveBeenCalledTimes(1)
    })

    it('is disabled when disabled prop is true', () => {
      const mockOnClick = jest.fn()
      render(<Button onClick={mockOnClick} disabled>Click me</Button>)
      
      expect(screen.getByTestId('test-button')).toBeDisabled()
    })

    it('does not call onClick when disabled', () => {
      const mockOnClick = jest.fn()
      render(<Button onClick={mockOnClick} disabled>Click me</Button>)
      
      fireEvent.click(screen.getByTestId('test-button'))
      expect(mockOnClick).not.toHaveBeenCalled()
    })
  })

  describe('Input Component', () => {
    it('renders input with value', () => {
      const mockOnChange = jest.fn()
      render(<Input value="test value" onChange={mockOnChange} />)
      
      const input = screen.getByTestId('test-input')
      expect(input).toBeInTheDocument()
      expect(input).toHaveValue('test value')
    })

    it('calls onChange when value changes', () => {
      const mockOnChange = jest.fn()
      render(<Input value="" onChange={mockOnChange} />)
      
      const input = screen.getByTestId('test-input')
      fireEvent.change(input, { target: { value: 'new value' } })
      
      expect(mockOnChange).toHaveBeenCalledWith('new value')
    })

    it('displays placeholder when provided', () => {
      const mockOnChange = jest.fn()
      render(<Input value="" onChange={mockOnChange} placeholder="Enter text" />)
      
      expect(screen.getByPlaceholderText('Enter text')).toBeInTheDocument()
    })
  })
})
