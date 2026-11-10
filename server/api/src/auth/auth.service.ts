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
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';

const BCRYPT_COST = 12;
// Compared against when the account does not exist, so response time does not reveal it.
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
    const existing = await this.prisma.user.findFirst({ where: { OR: conditions } });
    if (existing) {
      throw new ConflictException('An account with this email or phone already exists');
    }

    const role = await this.prisma.role.findUnique({ where: { code: 'CUSTOMER' } });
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
      // Two people registering the same email at the same moment.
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

  async refresh(refreshToken: string) {
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(refreshToken) },
      include: { user: { include: { roles: { include: { role: true } } } } },
    });
    if (!record) {
      throw new UnauthorizedException('Invalid session');
    }

    // A used token being presented again means it may have been stolen: end all sessions.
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

    // Rotation: the old token can be used only once.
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
      where: { tokenHash: sha256(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { success: true };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        roles: { include: { role: true } },
        hotelMemberships: {
          where: { isActive: true },
          include: { hotel: { select: { id: true, slug: true, name: true, nameAm: true } } },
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
      hotels: user.hotelMemberships.map((m) => ({ role: m.role, hotel: m.hotel })),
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

    // The refresh token is random; only its hash is stored in the database.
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
