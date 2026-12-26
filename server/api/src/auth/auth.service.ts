import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare, hash, hashSync } from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import type { Env } from '../config/env.validation';
import { normalizeEthiopianPhone } from '../common/utils/phone.util';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../integrations/email/email.service';
import type { ForgotPasswordDto } from './dto/forgot-password.dto';
import type { ResetPasswordDto } from './dto/reset-password.dto';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import type { UpdateProfileDto } from "./dto/update-profile.dto";

const BCRYPT_COST = 12;
const RESET_TOKEN_MINUTES = 30;
const DUMMY_HASH = hashSync('not-a-real-password', BCRYPT_COST);
const INVALID_LOGIN = 'Invalid email, phone or password';

type UserWithRoles = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  preferredLanguage: string;
  roles: { role: { code: string } }[];
};

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
    private readonly emailService: EmailService,
  ) {}

  async register(dto: RegisterDto, deviceName?: string) {
    const email = dto.email ? dto.email.trim().toLowerCase() : null;
    const phone = dto.phone ? normalizeEthiopianPhone(dto.phone) : null;

    if (!email && !phone) {
      throw new BadRequestException('Provide an email address or a phone number');
    }

    const conditions: Array<{ email: string } | { phone: string }> = [];
    if (email) conditions.push({ email });
    if (phone) conditions.push({ phone });

    const existing = await this.prisma.user.findFirst({
      where: { OR: conditions },
    });

    if (existing) {
      throw new ConflictException('An account with this email or phone already exists');
    }

    const role = await this.prisma.role.findUnique({
      where: { code: 'CUSTOMER' },
    });

    if (!role) {
      throw new InternalServerErrorException(
        'Platform roles are not set up. Run the database seed.',
      );
    }

    const passwordHash = await hash(dto.password, BCRYPT_COST);

    try {
      const user = await this.prisma.user.create({
        data: {
          email,
          phone,
          passwordHash,
          fullName: dto.fullName.trim(),
          preferredLanguage: dto.preferredLanguage ?? 'EN',
          roles: { create: { roleId: role.id } },
        },
        include: { roles: { include: { role: true } } },
      });

      return this.issueTokens(user, deviceName);
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ConflictException('An account with this email or phone already exists');
      }
      throw error;
    }
  }

  async login(dto: LoginDto, deviceName?: string) {
    const identifier = dto.identifier.trim();

    const where = identifier.includes('@')
      ? { email: identifier.toLowerCase() }
      : { phone: normalizeEthiopianPhone(identifier) ?? '__invalid__' };

    const user = await this.prisma.user.findFirst({
      where: { ...where, deletedAt: null },
      include: { roles: { include: { role: true } } },
    });

    const passwordOk = await compare(dto.password, user?.passwordHash ?? DUMMY_HASH);

    if (!user || !passwordOk || !user.isActive) {
      throw new UnauthorizedException(INVALID_LOGIN);
    }

    return this.issueTokens(user, deviceName);
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.trim().toLowerCase();

    const genericResponse = {
      message:
        'If an account exists with that email address, password reset instructions will be sent.',
    };

    const user = await this.prisma.user.findFirst({
      where: {
        email,
        deletedAt: null,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
      },
    });

    if (!user?.email) {
      return genericResponse;
    }

    const rawToken = randomBytes(32).toString('base64url');
    const tokenHash = sha256(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + RESET_TOKEN_MINUTES * 60 * 1000);

    await this.prisma.$transaction(async (tx) => {
      // Invalidate older outstanding reset links for this account.
      await tx.passwordResetToken.updateMany({
        where: {
          userId: user.id,
          usedAt: null,
        },
        data: {
          usedAt: now,
        },
      });

      await tx.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });
    });

    const appUrl = this.config.get('APP_PUBLIC_URL', { infer: true });
    const encodedToken = encodeURIComponent(rawToken);

    const webResetUrl = `${appUrl.replace(/\/$/, '')}/reset-password?token=${encodedToken}`;
    const mobileResetUrl = `gracehotel://reset-password?token=${encodedToken}`;

    try {
      await this.emailService.sendPasswordResetEmail(user.email, webResetUrl, mobileResetUrl);
    } catch (error) {
      // Do not leave a usable reset link when email delivery fails.
      await this.prisma.passwordResetToken.updateMany({
        where: {
          userId: user.id,
          tokenHash,
          usedAt: null,
        },
        data: {
          usedAt: new Date(),
        },
      });

      throw error;
    }

    return genericResponse;
  }

  async resetPassword(dto: ResetPasswordDto) {
    const now = new Date();
    const tokenHash = sha256(dto.token);

    const resetRecord = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        usedAt: true,
        user: {
          select: {
            id: true,
            isActive: true,
            deletedAt: true,
          },
        },
      },
    });

    if (
      !resetRecord ||
      resetRecord.usedAt ||
      resetRecord.expiresAt <= now ||
      !resetRecord.user.isActive ||
      resetRecord.user.deletedAt
    ) {
      throw new BadRequestException('This password reset link is invalid or has expired.');
    }

    const passwordHash = await hash(dto.password, BCRYPT_COST);

    await this.prisma.$transaction(async (tx) => {
      // Atomic claim prevents two simultaneous requests using one token.
      const claimed = await tx.passwordResetToken.updateMany({
        where: {
          id: resetRecord.id,
          userId: resetRecord.userId,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: {
          usedAt: now,
        },
      });

      if (claimed.count !== 1) {
        throw new BadRequestException('This password reset link is invalid or has expired.');
      }

      await tx.user.update({
        where: { id: resetRecord.userId },
        data: { passwordHash },
      });

      // Invalidate all other outstanding reset links.
      await tx.passwordResetToken.updateMany({
        where: {
          userId: resetRecord.userId,
          usedAt: null,
        },
        data: {
          usedAt: now,
        },
      });

      // Force every existing device to authenticate again.
      await tx.refreshToken.updateMany({
        where: {
          userId: resetRecord.userId,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });
    });

    return {
      success: true,
      message: 'Your password has been reset. Please log in again.',
    };
  }

  async refresh(refreshToken: string) {
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(refreshToken) },
      include: {
        user: { include: { roles: { include: { role: true } } } },
      },
    });

    if (!record) {
      throw new UnauthorizedException('Invalid session');
    }

    if (record.revokedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      throw new UnauthorizedException('Session expired, please log in again');
    }

    if (record.expiresAt < new Date() || !record.user.isActive || record.user.deletedAt) {
      throw new UnauthorizedException('Session expired, please log in again');
    }

    const rotated = await this.prisma.refreshToken.updateMany({
      where: { id: record.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    if (rotated.count === 0) {
      throw new UnauthorizedException('Session expired, please log in again');
    }

    return this.issueTokens(record.user, record.deviceName ?? undefined);
  }

  async logout(refreshToken: string) {
    await this.prisma.refreshToken.updateMany({
      where: {
        tokenHash: sha256(refreshToken),
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    return { success: true };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const fullName = dto.fullName?.trim();

    if (dto.fullName !== undefined && (!fullName || fullName.length < 2)) {
      throw new BadRequestException("Full name must contain at least 2 characters");
    }

    if (fullName === undefined && dto.preferredLanguage === undefined) {
      throw new BadRequestException("Provide at least one profile field to update");
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, isActive: true, deletedAt: true },
    });

    if (!user || user.deletedAt || !user.isActive) {
      throw new UnauthorizedException("Account not available");
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(fullName !== undefined ? { fullName } : {}),
        ...(dto.preferredLanguage !== undefined
          ? { preferredLanguage: dto.preferredLanguage }
          : {}),
      },
    });

    return this.me(userId);
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        roles: { include: { role: true } },
        hotelMemberships: {
          where: { isActive: true },
          include: {
            hotel: {
              select: {
                id: true,
                slug: true,
                name: true,
                nameAm: true,
              },
            },
          },
        },
      },
    });

    if (!user || user.deletedAt || !user.isActive) {
      throw new UnauthorizedException('Account not available');
    }

    return {
      ...this.publicUser(user),
      emailVerified: user.emailVerifiedAt !== null,
      phoneVerified: user.phoneVerifiedAt !== null,
      hotels: user.hotelMemberships.map((m) => ({
        role: m.role,
        hotel: m.hotel,
      })),
    };
  }

  private publicUser(user: UserWithRoles) {
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      preferredLanguage: user.preferredLanguage,
      roles: user.roles.map((r) => r.role.code),
    };
  }

  private async issueTokens(user: UserWithRoles, deviceName?: string) {
    const accessMinutes = this.config.get('ACCESS_TOKEN_MINUTES', { infer: true });
    const refreshDays = this.config.get('REFRESH_TOKEN_DAYS', { infer: true });

    const roles = user.roles.map((r) => r.role.code);

    const accessToken = await this.jwt.signAsync(
      { sub: user.id, roles },
      { expiresIn: accessMinutes * 60 },
    );

    const refreshToken = randomBytes(48).toString('base64url');

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(refreshToken),
        deviceName: deviceName ?? null,
        expiresAt: new Date(Date.now() + refreshDays * 24 * 60 * 60 * 1000),
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresInSeconds: accessMinutes * 60,
      user: this.publicUser(user),
    };
  }
}
