import { describe, it, expect, beforeEach, afterEach } from '@jest/globals'
import { setupServer } from 'msw/node'
import { rest } from 'msw'

// Mock API handlers
const handlers = [
  rest.get('/api/users', (req, res, ctx) => {
    return res(
      ctx.json([
        { id: 1, name: 'John Doe', email: 'john@example.com' },
        { id: 2, name: 'Jane Smith', email: 'jane@example.com' }
      ])
    )
  }),
  
  rest.post('/api/users', (req, res, ctx) => {
    return res(
      ctx.json({ id: 3, name: 'New User', email: 'new@example.com' }),
      ctx.status(201)
    )
  }),
  
  rest.get('/api/users/:id', (req, res, ctx) => {
    const { id } = req.params
    return res(
      ctx.json({ id: Number(id), name: 'User Name', email: 'user@example.com' })
    )
  }),
  
  rest.put('/api/users/:id', (req, res, ctx) => {
    return res(
      ctx.json({ id: 1, name: 'Updated User', email: 'updated@example.com' })
    )
  }),
  
  rest.delete('/api/users/:id', (req, res, ctx) => {
    return res(ctx.status(204))
  })
]

const server = setupServer(...handlers)

// Mock API service
class ApiService {
  private baseUrl: string

  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl
  }

  async get<T>(endpoint: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`)
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    return response.json()
  }

  async post<T>(endpoint: string, data: any): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    return response.json()
  }

  async put<T>(endpoint: string, data: any): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    return response.json()
  }

  async delete(endpoint: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'DELETE',
    })
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
  }
}

describe('API Integration Tests', () => {
  let apiService: ApiService

  beforeEach(() => {
    server.listen()
    apiService = new ApiService()
  })

  afterEach(() => {
    server.resetHandlers()
  })

  afterAll(() => {
    server.close()
  })

  describe('GET /api/users', () => {
    it('fetches all users successfully', async () => {
      const users = await apiService.get('/api/users')
      
      expect(users).toEqual([
        { id: 1, name: 'John Doe', email: 'john@example.com' },
        { id: 2, name: 'Jane Smith', email: 'jane@example.com' }
      ])
    })
  })

  describe('POST /api/users', () => {
    it('creates a new user successfully', async () => {
      const newUser = { name: 'New User', email: 'new@example.com' }
      const createdUser = await apiService.post('/api/users', newUser)
      
      expect(createdUser).toEqual({
        id: 3,
        name: 'New User',
        email: 'new@example.com'
      })
    })
  })

  describe('GET /api/users/:id', () => {
    it('fetches a specific user successfully', async () => {
      const user = await apiService.get('/api/users/1')
      
      expect(user).toEqual({
        id: 1,
        name: 'User Name',
        email: 'user@example.com'
      })
    })
  })

  describe('PUT /api/users/:id', () => {
    it('updates a user successfully', async () => {
      const updatedData = { name: 'Updated User', email: 'updated@example.com' }
      const updatedUser = await apiService.put('/api/users/1', updatedData)
      
      expect(updatedUser).toEqual({
        id: 1,
        name: 'Updated User',
        email: 'updated@example.com'
      })
    })
  })

  describe('DELETE /api/users/:id', () => {
    it('deletes a user successfully', async () => {
      await expect(apiService.delete('/api/users/1')).resolves.not.toThrow()
    })
  })

  describe('Error Handling', () => {
    it('handles server errors gracefully', async () => {
      server.use(
        rest.get('/api/users', (req, res, ctx) => {
          return res(ctx.status(500), ctx.json({ error: 'Internal Server Error' }))
        })
      )

      await expect(apiService.get('/api/users')).rejects.toThrow('HTTP error! status: 500')
    })

    it('handles network errors gracefully', async () => {
      server.use(
        rest.get('/api/users', (req, res, ctx) => {
          return res.networkError('Network error')
        })
      )

      await expect(apiService.get('/api/users')).rejects.toThrow()
    })
  })
})
