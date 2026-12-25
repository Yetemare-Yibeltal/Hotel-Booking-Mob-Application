import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PlatformAdminGuard } from '../platform-admin/platform-admin.guard';
import { PlatformSupportController, SupportController } from './support.controller';
import { SupportService } from './support.service';

@Module({
  imports: [AuthModule],
  controllers: [SupportController, PlatformSupportController],
  providers: [SupportService, PlatformAdminGuard],
  exports: [SupportService],
})
export class SupportModule {}
