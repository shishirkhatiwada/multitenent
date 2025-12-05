import { prisma } from '../../config/database';
import { Session } from '../../models/mongodb/Session';
import { EncryptionUtil } from '../../utils/encryption.util';
import { JWTUtil } from '../../utils/jwt.util';
import { AuthTokens } from '../../types';
import crypto from 'crypto';

export interface RegisterDto {
  email: string;
  password: string;
  role?: 'STORE_OWNER' | 'CUSTOMER';
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface RefreshTokenDto {
  refreshToken: string;
}

export interface PasswordResetRequestDto {
  email: string;
}

export interface PasswordResetConfirmDto {
  token: string;
  newPassword: string;
}

export interface DeviceInfo {
  userAgent: string;
  ip: string;
}

export class AuthService {
  /**
   * Register a new user
   */
  static async register(
    data: RegisterDto,
    deviceInfo: DeviceInfo
  ): Promise<{ user: any; tokens: AuthTokens }> {
    const { email, password, role = 'STORE_OWNER' } = data;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // Validate password strength
    const passwordValidation = EncryptionUtil.validatePasswordStrength(password);
    if (!passwordValidation.isValid) {
      throw new Error(`Password validation failed: ${passwordValidation.errors.join(', ')}`);
    }

    // Hash password
    const passwordHash = await EncryptionUtil.hashPassword(password);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role,
      },
      select: {
        id: true,
        email: true,
        role: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Generate tokens
    const tokens = JWTUtil.generateTokens({
      userId: user.id,
      role: user.role,
    });

    // Store refresh token in MongoDB
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    await Session.create({
      userId: user.id,
      refreshToken: tokens.refreshToken,
      deviceInfo,
      expiresAt,
    });

    return { user, tokens };
  }

  /**
   * Login user
   */
  static async login(
    data: LoginDto,
    deviceInfo: DeviceInfo
  ): Promise<{ user: any; tokens: AuthTokens }> {
    const { email, password } = data;

    // Find user with their owned stores
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        ownedStores: {
          select: {
            id: true,
            status: true,
          },
          where: {
            status: 'ACTIVE',
          },
          take: 1,
        },
      },
    });

    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Verify password
    const isPasswordValid = await EncryptionUtil.comparePassword(
      password,
      user.passwordHash
    );

    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    // Get the user's store ID (if they own a store)
    const storeId = user.ownedStores[0]?.id;

    // Generate tokens
    const tokens = JWTUtil.generateTokens({
      userId: user.id,
      role: user.role,
      storeId,
    });

    // Store refresh token in MongoDB
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    await Session.create({
      userId: user.id,
      refreshToken: tokens.refreshToken,
      deviceInfo,
      expiresAt,
    });

    // Return user without password hash
    const { passwordHash, ...userWithoutPassword } = user;

    return { user: userWithoutPassword, tokens };
  }

  /**
   * Refresh access token
   */
  static async refreshToken(data: RefreshTokenDto): Promise<AuthTokens> {
    const { refreshToken } = data;

    // Verify refresh token
    let decoded;
    try {
      decoded = JWTUtil.verifyRefreshToken(refreshToken);
    } catch (error) {
      throw new Error('Invalid or expired refresh token');
    }

    // Check if refresh token exists in database
    const session = await Session.findOne({
      refreshToken,
      userId: decoded.userId,
    });

    if (!session) {
      throw new Error('Refresh token not found or has been revoked');
    }

    // Check if session has expired
    if (session.expiresAt < new Date()) {
      await Session.deleteOne({ _id: session._id });
      throw new Error('Refresh token has expired');
    }

    // Get user with their owned stores to ensure they still exist
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        ownedStores: {
          select: {
            id: true,
            status: true,
          },
          where: {
            status: 'ACTIVE',
          },
          take: 1,
        },
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Get the user's store ID (if they own a store)
    const storeId = user.ownedStores[0]?.id;

    // Generate new tokens
    const tokens = JWTUtil.generateTokens({
      userId: user.id,
      role: user.role,
      storeId,
    });

    // Update session with new refresh token
    const newExpiresAt = new Date();
    newExpiresAt.setDate(newExpiresAt.getDate() + 7);

    await Session.updateOne(
      { _id: session._id },
      {
        refreshToken: tokens.refreshToken,
        expiresAt: newExpiresAt,
      }
    );

    return tokens;
  }

  /**
   * Logout user (revoke refresh token)
   */
  static async logout(refreshToken: string): Promise<void> {
    await Session.deleteOne({ refreshToken });
  }

  /**
   * Request password reset
   */
  static async requestPasswordReset(
    data: PasswordResetRequestDto
  ): Promise<{ resetToken: string }> {
    const { email } = data;

    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      // Don't reveal if user exists or not for security
      // But still return a token format response
      throw new Error('If the email exists, a password reset link has been sent');
    }

    // Generate reset token (valid for 1 hour)
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    // Store hashed token in MongoDB with expiration
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1); // 1 hour

    await Session.create({
      userId: user.id,
      refreshToken: hashedToken, // Reusing refreshToken field for reset token
      deviceInfo: {
        userAgent: 'password-reset',
        ip: '0.0.0.0',
      },
      expiresAt,
    });

    // In production, send email with reset link
    // For now, return the token (in production, this would be sent via email)
    return { resetToken };
  }

  /**
   * Confirm password reset
   */
  static async confirmPasswordReset(
    data: PasswordResetConfirmDto
  ): Promise<void> {
    const { token, newPassword } = data;

    // Hash the provided token to match stored format
    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    // Find session with reset token
    const session = await Session.findOne({
      refreshToken: hashedToken,
      deviceInfo: {
        userAgent: 'password-reset',
        ip: '0.0.0.0',
      },
    });

    if (!session) {
      throw new Error('Invalid or expired reset token');
    }

    // Check if token has expired
    if (session.expiresAt < new Date()) {
      await Session.deleteOne({ _id: session._id });
      throw new Error('Reset token has expired');
    }

    // Validate new password strength
    const passwordValidation = EncryptionUtil.validatePasswordStrength(newPassword);
    if (!passwordValidation.isValid) {
      throw new Error(`Password validation failed: ${passwordValidation.errors.join(', ')}`);
    }

    // Hash new password
    const passwordHash = await EncryptionUtil.hashPassword(newPassword);

    // Update user password
    await prisma.user.update({
      where: { id: session.userId },
      data: { passwordHash },
    });

    // Delete the reset token session
    await Session.deleteOne({ _id: session._id });

    // Optionally: Revoke all other sessions for this user for security
    await Session.deleteMany({
      userId: session.userId,
      deviceInfo: {
        userAgent: { $ne: 'password-reset' },
      },
    });
  }

  /**
   * Get user by ID
   */
  static async getUserById(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    return user;
  }
}
