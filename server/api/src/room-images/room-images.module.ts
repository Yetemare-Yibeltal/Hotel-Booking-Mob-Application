import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { StorageModule } from '../integrations/storage/storage.module';

import { RoomImagesController } from './room-images.controller';
import { RoomImagesService } from './room-images.service';

@Module({
  imports: [PrismaModule, AuthModule, StorageModule],
  controllers: [RoomImagesController],
  providers: [RoomImagesService],
  exports: [RoomImagesService],
})
export class RoomImagesModule {}
