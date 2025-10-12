import { render } from '@testing-library/react'
import { describe, it, expect } from '@jest/globals'

// Mock components for snapshot testing
const Button = ({ children, variant = 'primary', size = 'medium' }: {
  children: React.ReactNode
  variant?: 'primary' | 'secondary' | 'danger'
  size?: 'small' | 'medium' | 'large'
}) => (
  <button 
    className={`btn btn-${variant} btn-${size}`}
    data-testid="button"
  >
    {children}
  </button>
)

const Card = ({ title, content, image }: {
  title: string
  content: string
  image?: string
}) => (
  <div className="card" data-testid="card">
    {image && <img src={image} alt={title} className="card-image" />}
    <div className="card-content">
      <h3 className="card-title">{title}</h3>
      <p className="card-content">{content}</p>
    </div>
  </div>
)

const Modal = ({ isOpen, onClose, children }: {
  isOpen: boolean
  onClose: () => void
  children: React.ReactNode
}) => (
  isOpen ? (
    <div className="modal-overlay" data-testid="modal">
      <div className="modal-content">
        <button className="modal-close" onClick={onClose}>×</button>
        {children}
      </div>
    </div>
  ) : null
)

describe('Component Snapshot Tests', () => {
  describe('Button Component', () => {
    it('matches snapshot for primary button', () => {
      const { container } = render(
        <Button variant="primary" size="medium">
          Click me
        </Button>
      )
      expect(container.firstChild).toMatchSnapshot()
    })

    it('matches snapshot for secondary button', () => {
      const { container } = render(
        <Button variant="secondary" size="large">
          Cancel
        </Button>
      )
      expect(container.firstChild).toMatchSnapshot()
    })

    it('matches snapshot for danger button', () => {
      const { container } = render(
        <Button variant="danger" size="small">
          Delete
        </Button>
      )
      expect(container.firstChild).toMatchSnapshot()
    })
  })

  describe('Card Component', () => {
    it('matches snapshot for card without image', () => {
      const { container } = render(
        <Card 
          title="Product Title"
          content="This is a product description"
        />
      )
      expect(container.firstChild).toMatchSnapshot()
    })

    it('matches snapshot for card with image', () => {
      const { container } = render(
        <Card 
          title="Product Title"
          content="This is a product description"
          image="/images/product.jpg"
        />
      )
      expect(container.firstChild).toMatchSnapshot()
    })
  })

  describe('Modal Component', () => {
    it('matches snapshot for open modal', () => {
      const { container } = render(
        <Modal isOpen={true} onClose={() => {}}>
          <div>Modal content</div>
        </Modal>
      )
      expect(container.firstChild).toMatchSnapshot()
    })

    it('matches snapshot for closed modal', () => {
      const { container } = render(
        <Modal isOpen={false} onClose={() => {}}>
          <div>Modal content</div>
        </Modal>
      )
      expect(container.firstChild).toMatchSnapshot()
    })
  })

  describe('Complex Component Combinations', () => {
    it('matches snapshot for product card with buttons', () => {
      const { container } = render(
        <div className="product-card">
          <Card 
            title="Laptop"
            content="High-performance laptop for professionals"
            image="/images/laptop.jpg"
          />
          <div className="product-actions">
            <Button variant="primary" size="small">Add to Cart</Button>
            <Button variant="secondary" size="small">View Details</Button>
          </div>
        </div>
      )
      expect(container.firstChild).toMatchSnapshot()
    })

    it('matches snapshot for modal with form', () => {
      const { container } = render(
        <Modal isOpen={true} onClose={() => {}}>
          <form className="modal-form">
            <h2>Contact Us</h2>
            <div className="form-group">
              <label htmlFor="name">Name</label>
              <input type="text" id="name" name="name" />
            </div>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input type="email" id="email" name="email" />
            </div>
            <div className="form-group">
              <label htmlFor="message">Message</label>
              <textarea id="message" name="message" rows={4} />
            </div>
            <div className="form-actions">
              <Button variant="secondary" size="medium">Cancel</Button>
              <Button variant="primary" size="medium">Send</Button>
            </div>
          </form>
        </Modal>
      )
      expect(container.firstChild).toMatchSnapshot()
    })
  })
})
