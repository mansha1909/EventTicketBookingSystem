import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDatabase, DatabaseHandle } from '../../src/db/database';
import { UserRepository } from '../../src/repositories/userRepository';
import { AuthService } from '../../src/services/authService';
import { ConflictError, UnauthorizedError, ValidationError } from '../../src/domain/errors';

describe('AuthService (Unit)', () => {
  let dbPath: string;
  let db: DatabaseHandle;
  let authService: AuthService;

  beforeEach(() => {
    dbPath = path.join(os.tmpdir(), `auth-unit-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);
    db = createDatabase(dbPath);
    const userRepo = new UserRepository(db);
    authService = new AuthService(userRepo, {
      jwtSecret: 'test-secret-key',
      jwtExpiresIn: '1h',
    });
  });

  afterEach(() => {
    db.close();
    if (fs.existsSync(dbPath)) {
      fs.unlinkSync(dbPath);
    }
  });

  it('registers a new user with hashed password and returns a JWT token', async () => {
    const result = await authService.register({
      name: 'Alice Johnson',
      email: 'Alice@Example.com',
      password: 'Password123!',
    });

    expect(result.user.id).toBeTypeOf('number');
    expect(result.user.name).toBe('Alice Johnson');
    expect(result.user.email).toBe('alice@example.com');
    expect(result.user.role).toBe('user');
    expect((result.user as Record<string, unknown>).passwordHash).toBeUndefined();
    expect(result.token).toBeTypeOf('string');
    expect(result.token.split('.')).toHaveLength(3);
  });

  it('rejects registration with duplicate email (case-insensitive)', async () => {
    await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    await expect(
      authService.register({
        name: 'Alice Two',
        email: 'ALICE@example.com',
        password: 'Password123!',
      })
    ).rejects.toThrow(ConflictError);
  });

  it('rejects registration with invalid email or short password', async () => {
    await expect(
      authService.register({
        name: 'Alice',
        email: 'not-an-email',
        password: 'Password123!',
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      authService.register({
        name: 'Alice',
        email: 'alice@example.com',
        password: '123',
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      authService.register({
        name: '   ',
        email: 'alice@example.com',
        password: 'Password123!',
      })
    ).rejects.toThrow(ValidationError);
  });

  it('logs in an existing user with valid credentials and verifies token payload', async () => {
    await authService.register({
      name: 'Bob Smith',
      email: 'bob@example.com',
      password: 'SecretPassword1',
    });

    const loginResult = await authService.login({
      email: 'BOB@example.com',
      password: 'SecretPassword1',
    });

    expect(loginResult.user.email).toBe('bob@example.com');
    expect(loginResult.token).toBeTypeOf('string');

    const payload = authService.verifyToken(loginResult.token);
    expect(payload.userId).toBe(loginResult.user.id);
    expect(payload.email).toBe('bob@example.com');
    expect(payload.role).toBe('user');
  });

  it('rejects login with wrong password or unknown email', async () => {
    await authService.register({
      name: 'Bob Smith',
      email: 'bob@example.com',
      password: 'SecretPassword1',
    });

    await expect(
      authService.login({
        email: 'bob@example.com',
        password: 'WrongPassword',
      })
    ).rejects.toThrow(UnauthorizedError);

    await expect(
      authService.login({
        email: 'nobody@example.com',
        password: 'SecretPassword1',
      })
    ).rejects.toThrow(UnauthorizedError);
  });
});
