import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { ConflictError, UnauthorizedError, ValidationError } from '../domain/errors';
import { AuthTokenPayload, PublicUser, User, UserRole } from '../domain/types';
import { IUserRepository } from '../repositories/interfaces';

export interface AuthConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: PublicUser;
  token: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_ROUNDS = 10;

function toPublicUser(user: User): PublicUser {
  const { passwordHash: _ignored, ...publicUser } = user;
  return publicUser;
}

/**
 * Handles user registration, credential verification, and JWT issuance.
 */
export class AuthService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly config: AuthConfig
  ) {}

  async register(input: RegisterInput): Promise<AuthResponse> {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!name) {
      throw new ValidationError('Name is required');
    }
    if (!EMAIL_REGEX.test(email)) {
      throw new ValidationError('A valid email address is required');
    }
    if (password.length < 6) {
      throw new ValidationError('Password must be at least 6 characters long');
    }

    const existing = this.userRepo.findByEmail(email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const role: UserRole = input.role === 'admin' ? 'admin' : 'user';
    const user = this.userRepo.create({
      name,
      email,
      passwordHash,
      role,
    });

    const token = this.signToken(user);
    return {
      user: toPublicUser(user),
      token,
    };
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!email || !password) {
      throw new ValidationError('Email and password are required');
    }

    const user = this.userRepo.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const token = this.signToken(user);
    return {
      user: toPublicUser(user),
      token,
    };
  }

  verifyToken(token: string): AuthTokenPayload {
    try {
      const decoded = jwt.verify(token, this.config.jwtSecret) as AuthTokenPayload;
      if (!decoded || typeof decoded.userId !== 'number' || !decoded.role) {
        throw new UnauthorizedError('Invalid token payload');
      }
      return decoded;
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }

  private signToken(user: User): string {
    const payload: AuthTokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };
    const options: SignOptions = {
      expiresIn: this.config.jwtExpiresIn as SignOptions['expiresIn'],
    };
    return jwt.sign(payload, this.config.jwtSecret, options);
  }
}
