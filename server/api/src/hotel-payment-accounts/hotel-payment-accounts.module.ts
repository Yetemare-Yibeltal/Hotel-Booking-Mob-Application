import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { HotelPaymentAccountsController } from './hotel-payment-accounts.controller';
import { HotelPaymentAccountsService } from './hotel-payment-accounts.service';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [HotelPaymentAccountsController],
  providers: [HotelPaymentAccountsService],
  exports: [HotelPaymentAccountsService],
})
export class HotelPaymentAccountsModule {}
