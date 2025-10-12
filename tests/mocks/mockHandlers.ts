import { rest } from 'msw'

export const handlers = [
  // Auth endpoints
  rest.post('/api/auth/login', (req, res, ctx) => {
    return res(
      ctx.json({
        user: { id: 1, name: 'Test User', email: 'test@example.com' },
        token: 'mock-jwt-token'
      })
    )
  }),

  rest.post('/api/auth/register', (req, res, ctx) => {
    return res(
      ctx.status(201),
      ctx.json({
        user: { id: 2, name: 'New User', email: 'new@example.com' },
        token: 'mock-jwt-token'
      })
    )
  }),

  rest.post('/api/auth/logout', (req, res, ctx) => {
    return res(ctx.status(200))
  }),

  // User endpoints
  rest.get('/api/users', (req, res, ctx) => {
    return res(
      ctx.json([
        { id: 1, name: 'John Doe', email: 'john@example.com' },
        { id: 2, name: 'Jane Smith', email: 'jane@example.com' }
      ])
    )
  }),

  rest.get('/api/users/:id', (req, res, ctx) => {
    const { id } = req.params
    return res(
      ctx.json({
        id: Number(id),
        name: 'User Name',
        email: 'user@example.com'
      })
    )
  }),

  rest.put('/api/users/:id', (req, res, ctx) => {
    return res(
      ctx.json({
        id: 1,
        name: 'Updated User',
        email: 'updated@example.com'
      })
    )
  }),

  rest.delete('/api/users/:id', (req, res, ctx) => {
    return res(ctx.status(204))
  }),

  // Product endpoints
  rest.get('/api/products', (req, res, ctx) => {
    return res(
      ctx.json([
        { id: 1, name: 'Laptop', price: 999.99, category: 'electronics' },
        { id: 2, name: 'Phone', price: 699.99, category: 'electronics' }
      ])
    )
  }),

  rest.get('/api/products/:id', (req, res, ctx) => {
    const { id } = req.params
    return res(
      ctx.json({
        id: Number(id),
        name: 'Product Name',
        price: 99.99,
        category: 'electronics'
      })
    )
  }),

  // Cart endpoints
  rest.get('/api/cart', (req, res, ctx) => {
    return res(
      ctx.json({
        items: [
          { id: 1, productId: 1, quantity: 2, price: 999.99 },
          { id: 2, productId: 2, quantity: 1, price: 699.99 }
        ],
        total: 2699.97
      })
    )
  }),

  rest.post('/api/cart/items', (req, res, ctx) => {
    return res(
      ctx.status(201),
      ctx.json({
        id: 3,
        productId: 1,
        quantity: 1,
        price: 999.99
      })
    )
  }),

  rest.put('/api/cart/items/:id', (req, res, ctx) => {
    return res(
      ctx.json({
        id: 1,
        productId: 1,
        quantity: 3,
        price: 999.99
      })
    )
  }),

  rest.delete('/api/cart/items/:id', (req, res, ctx) => {
    return res(ctx.status(204))
  }),

  // Order endpoints
  rest.post('/api/orders', (req, res, ctx) => {
    return res(
      ctx.status(201),
      ctx.json({
        id: 1,
        orderNumber: 'ORD-123456',
        status: 'pending',
        total: 2699.97
      })
    )
  }),

  rest.get('/api/orders', (req, res, ctx) => {
    return res(
      ctx.json([
        { id: 1, orderNumber: 'ORD-123456', status: 'completed', total: 999.99 },
        { id: 2, orderNumber: 'ORD-123457', status: 'pending', total: 699.99 }
      ])
    )
  }),

  rest.get('/api/orders/:id', (req, res, ctx) => {
    const { id } = req.params
    return res(
      ctx.json({
        id: Number(id),
        orderNumber: 'ORD-123456',
        status: 'completed',
        total: 999.99,
        items: [
          { productId: 1, name: 'Laptop', quantity: 1, price: 999.99 }
        ]
      })
    )
  }),

  // Health check
  rest.get('/api/health', (req, res, ctx) => {
    return res(
      ctx.json({
        status: 'healthy',
        timestamp: new Date().toISOString()
      })
    )
  }),

  // Error simulation
  rest.get('/api/error', (req, res, ctx) => {
    return res(
      ctx.status(500),
      ctx.json({
        error: 'Internal Server Error',
        message: 'Something went wrong'
      })
    )
  })
]

// Mock data for testing
export const mockUsers = [
  { id: 1, name: 'John Doe', email: 'john@example.com' },
  { id: 2, name: 'Jane Smith', email: 'jane@example.com' }
]

export const mockProducts = [
  { id: 1, name: 'Laptop', price: 999.99, category: 'electronics' },
  { id: 2, name: 'Phone', price: 699.99, category: 'electronics' }
]

export const mockCart = {
  items: [
    { id: 1, productId: 1, quantity: 2, price: 999.99 },
    { id: 2, productId: 2, quantity: 1, price: 699.99 }
  ],
  total: 2699.97
}

export const mockOrder = {
  id: 1,
  orderNumber: 'ORD-123456',
  status: 'completed',
  total: 999.99,
  items: [
    { productId: 1, name: 'Laptop', quantity: 1, price: 999.99 }
  ]
}
