
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  HotelPaymentAccountType,
  HotelRole,
} from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHotelPaymentAccountDto } from './dto/create-hotel-payment-account.dto';
import { UpdateHotelPaymentAccountDto } from './dto/update-hotel-payment-account.dto';

@Injectable()
export class HotelPaymentAccountsService {
  constructor(private readonly prisma: PrismaService) {}

  private async authorizeManager(userId: string, hotelId: string) {
    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        userId,
        hotelId,
        isActive: true,
        role: {
          in: [HotelRole.HOTEL_OWNER, HotelRole.HOTEL_MANAGER],
        },
      },
      select: { id: true },
    });

    if (!membership) {
      throw new ForbiddenException(
        'Only active hotel owners and managers can manage payment accounts.',
      );
    }
  }

  private validateAccount(
    type: HotelPaymentAccountType,
    providerName: string,
    accountHolderName: string,
    accountNumber?: string | null,
    phoneNumber?: string | null,
  ) {
    if (!providerName?.trim()) {
      throw new BadRequestException('Provider or bank name is required.');
    }

    if (!accountHolderName?.trim()) {
      throw new BadRequestException('Account holder name is required.');
    }

    if (type === HotelPaymentAccountType.BANK_TRANSFER) {
      if (!accountNumber?.trim()) {
        throw new BadRequestException(
          'A bank account number is required for bank transfers.',
        );
      }

      if (phoneNumber?.trim()) {
        throw new BadRequestException(
          'A phone number is not used for bank transfer accounts.',
        );
      }
    }

    if (type === HotelPaymentAccountType.TELEBIRR) {
      if (!phoneNumber?.trim()) {
        throw new BadRequestException(
          'A Telebirr phone number is required.',
        );
      }

      if (accountNumber?.trim()) {
        throw new BadRequestException(
          'An account number is not used for Telebirr accounts.',
        );
      }
    }
  }

  async create(
    userId: string,
    hotelId: string,
    dto: CreateHotelPaymentAccountDto,
  ) {
    await this.authorizeManager(userId, hotelId);

    this.validateAccount(
      dto.type,
      dto.providerName,
      dto.accountHolderName,
      dto.accountNumber,
      dto.phoneNumber,
    );

    return this.prisma.hotelPaymentAccount.create({
      data: {
        hotelId,
        type: dto.type,
        providerName: dto.providerName.trim(),
        accountNumber: dto.accountNumber?.trim() || null,
        phoneNumber: dto.phoneNumber?.trim() || null,
        accountHolderName: dto.accountHolderName.trim(),
        instructions: dto.instructions?.trim() || null,
        isActive: dto.isActive ?? true,
        displayOrder: dto.displayOrder ?? 0,
      },
    });
  }

  async findForStaff(userId: string, hotelId: string) {
    await this.authorizeManager(userId, hotelId);

    return this.prisma.hotelPaymentAccount.findMany({
      where: { hotelId },
      orderBy: [
        { displayOrder: 'asc' },
        { createdAt: 'asc' },
      ],
    });
  }

  async update(
    userId: string,
    hotelId: string,
    accountId: string,
    dto: UpdateHotelPaymentAccountDto,
  ) {
    await this.authorizeManager(userId, hotelId);

    const existing = await this.prisma.hotelPaymentAccount.findFirst({
      where: { id: accountId, hotelId },
    });

    if (!existing) {
      throw new NotFoundException('Payment account not found.');
    }

    const type = dto.type ?? existing.type;
    const providerName = dto.providerName ?? existing.providerName;
    const accountHolderName =
      dto.accountHolderName ?? existing.accountHolderName;
    const accountNumber =
      type === HotelPaymentAccountType.TELEBIRR
        ? null
        : dto.accountNumber === undefined
          ? existing.accountNumber
          : dto.accountNumber;
    const phoneNumber =
      type === HotelPaymentAccountType.BANK_TRANSFER
        ? null
        : dto.phoneNumber === undefined
          ? existing.phoneNumber
          : dto.phoneNumber;

    this.validateAccount(
      type,
      providerName,
      accountHolderName,
      accountNumber,
      phoneNumber,
    );

    return this.prisma.hotelPaymentAccount.update({
      where: { id: existing.id },
      data: {
        type,
        providerName: providerName.trim(),
        accountNumber: accountNumber?.trim() || null,
        phoneNumber: phoneNumber?.trim() || null,
        accountHolderName: accountHolderName.trim(),
        instructions:
          dto.instructions === undefined
            ? existing.instructions
            : dto.instructions?.trim() || null,
        isActive: dto.isActive ?? existing.isActive,
        displayOrder: dto.displayOrder ?? existing.displayOrder,
      },
    });
  }

  async remove(
    userId: string,
    hotelId: string,
    accountId: string,
  ) {
    await this.authorizeManager(userId, hotelId);

    const existing = await this.prisma.hotelPaymentAccount.findFirst({
      where: { id: accountId, hotelId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Payment account not found.');
    }

    await this.prisma.hotelPaymentAccount.delete({
      where: { id: existing.id },
    });

    return { message: 'Payment account deleted successfully.' };
  }

  async findActiveForCustomer(slug: string) {
    const hotel = await this.prisma.hotel.findFirst({
      where: {
        slug,
        status: 'ACTIVE',
        deletedAt: null,
      },
      select: { id: true },
    });

    if (!hotel) {
      throw new NotFoundException('Hotel not found.');
    }

    return this.prisma.hotelPaymentAccount.findMany({
      where: {
        hotelId: hotel.id,
        isActive: true,
      },
      select: {
        id: true,
        type: true,
        providerName: true,
        accountNumber: true,
        phoneNumber: true,
        accountHolderName: true,
        instructions: true,
      },
      orderBy: [
        { displayOrder: 'asc' },
        { createdAt: 'asc' },
      ],
    });
  }
}
