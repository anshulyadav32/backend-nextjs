import fetch from 'cross-fetch';

describe('API Endpoints', () => {
  it('should return 200 for /api/health', async () => {
    const res = await fetch('https://backend-nextjs-4veuaqv6d-anshul-yadavs-projects-b5ac59da.vercel.app/api/health');
    expect(res.status).toBe(200);
  });

  it('should return 401 for /api/admin when not authenticated', async () => {
    const res = await fetch('https://backend-nextjs-4veuaqv6d-anshul-yadavs-projects-b5ac59da.vercel.app/api/admin');
    expect(res.status).toBe(401);
  });

  it('should return 404 for unknown endpoint', async () => {
    const res = await fetch('https://backend-nextjs-4veuaqv6d-anshul-yadavs-projects-b5ac59da.vercel.app/api/unknown');
    expect(res.status).toBe(404);
  });
});
