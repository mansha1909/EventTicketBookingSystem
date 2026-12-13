import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDatabase, DatabaseHandle } from '../../src/db/database';
import { createApp } from '../../src/app';

describe('Auth API Endpoints (Integration)', () => {
  let dbPath: string;
  let db: DatabaseHandle;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    dbPath = path.join(os.tmpdir(), `auth-int-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);
    db = createDatabase(dbPath);
    app = createApp(db, { jwtSecret: 'integration-secret', jwtExpiresIn: '1h' });
  });

  afterEach(() => {
    db.close();
    if (fs.existsSync(dbPath)) {
      fs.unlinkSync(dbPath);
    }
  });

  it('POST /api/auth/register creates a user and returns 201 with token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'StrongPassword123',
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      name: 'Jane Doe',
      email: 'jane@example.com',
      role: 'user',
    });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.token).toBeTypeOf('string');
  });

  it('POST /api/auth/register returns 409 for duplicate email', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'StrongPassword123',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Jane Two',
      email: 'jane@example.com',
      password: 'StrongPassword123',
    });

    expect(res.status).toBe(409);
    expect(res.body.error).toBeTruthy();
  });

  it('POST /api/auth/register returns 400 on missing or invalid fields', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'bad-email',
      password: '12',
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it('POST /api/auth/login returns 200 and token for valid credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'John Doe',
      email: 'john@example.com',
      password: 'MyPassword99',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'john@example.com',
      password: 'MyPassword99',
    });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('john@example.com');
    expect(res.body.token).toBeTypeOf('string');
  });

  it('POST /api/auth/login returns 401 for invalid password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'John Doe',
      email: 'john@example.com',
      password: 'MyPassword99',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'john@example.com',
      password: 'WrongPassword',
    });

    expect(res.status).toBe(401);
    expect(res.body.error).toBeTruthy();
  });
});
