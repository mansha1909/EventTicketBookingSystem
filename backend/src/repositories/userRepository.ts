import { DatabaseHandle } from '../db/database';
import { User, UserRole } from '../domain/types';
import { CreateUserInput, IUserRepository } from './interfaces';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

function mapUserRow(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at,
  };
}

/**
 * SQLite-backed repository for user persistence.
 */
export class UserRepository implements IUserRepository {
  constructor(private readonly db: DatabaseHandle) {}

  findByEmail(email: string): User | null {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE LOWER(email) = LOWER(?)'
    );
    const row = stmt.get(email) as UserRow | undefined;
    return row ? mapUserRow(row) : null;
  }

  findById(id: number): User | null {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?'
    );
    const row = stmt.get(id) as UserRow | undefined;
    return row ? mapUserRow(row) : null;
  }

  create(input: CreateUserInput): User {
    const createdAt = new Date().toISOString();
    const stmt = this.db.prepare(
      'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    const result = stmt.run(input.name, input.email, input.passwordHash, input.role, createdAt);
    const insertedId = Number(result.lastInsertRowid);
    const created = this.findById(insertedId);
    if (!created) {
      throw new Error('Failed to load newly created user');
    }
    return created;
  }
}
