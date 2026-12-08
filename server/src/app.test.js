import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from './app.js';

describe('PostPilot API', () => {
  it('returns API health', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.success).not.toBe(false);
  });

  it('returns a consistent 404 response', async () => {
    const response = await request(app).get('/api/v1/not-a-route');
    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ success: false });
  });

  it('rejects an invalid Facebook OAuth callback', async () => {
    const response = await request(app).get('/api/v1/integrations/facebook/callback');
    expect(response.status).toBe(400);
  });

});
