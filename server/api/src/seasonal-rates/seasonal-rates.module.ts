import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { SeasonalRatesController } from './seasonal-rates.controller';
import { SeasonalRatesService } from './seasonal-rates.service';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [SeasonalRatesController],
  providers: [SeasonalRatesService],
  exports: [SeasonalRatesService],
})
export class SeasonalRatesModule {}
