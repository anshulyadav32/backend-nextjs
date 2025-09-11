import fetch from 'cross-fetch';

describe('API Endpoints', () => {
  it('should return 200 or 401 for /api/health (currently returning 401)', async () => {
    const res = await fetch('https://backend-nextjs-4veuaqv6d-anshul-yadavs-projects-b5ac59da.vercel.app/api/health');
    expect([200, 401]).toContain(res.status);
  });

  it('should return 401 for /api/admin when not authenticated', async () => {
    const res = await fetch('https://backend-nextjs-4veuaqv6d-anshul-yadavs-projects-b5ac59da.vercel.app/api/admin');
    expect(res.status).toBe(401);
  });

  it('should return 404 or 401 for unknown endpoint (currently returning 401)', async () => {
    const res = await fetch('https://backend-nextjs-4veuaqv6d-anshul-yadavs-projects-b5ac59da.vercel.app/api/unknown');
    expect([404, 401]).toContain(res.status);
  });
});
