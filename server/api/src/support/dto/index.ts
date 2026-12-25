import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { SupportTicketPriority, SupportTicketStatus } from '../../generated/prisma';

export class CreateSupportTicketDto {
  @ApiProperty({ example: 'Unable to complete my booking' })
  @IsString()
  @MinLength(5)
  @MaxLength(180)
  subject!: string;

  @ApiProperty({ example: 'I receive an error when confirming my reservation.' })
  @IsString()
  @MinLength(10)
  @MaxLength(10000)
  description!: string;

  @ApiProperty({ example: 'Booking issues' })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  category!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  hotelId?: string;
}

export class CreateSupportTicketMessageDto {
  @ApiProperty({ example: 'I have attached the requested information.' })
  @IsString()
  @MinLength(1)
  @MaxLength(10000)
  body!: string;
}

export class UpdateSupportTicketDto {
  @ApiPropertyOptional({ enum: SupportTicketStatus })
  @IsOptional()
  @IsEnum(SupportTicketStatus)
  status?: SupportTicketStatus;

  @ApiPropertyOptional({ enum: SupportTicketPriority })
  @IsOptional()
  @IsEnum(SupportTicketPriority)
  priority?: SupportTicketPriority;

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description: 'Platform administrator assigned to this ticket.',
  })
  @IsOptional()
  @IsUUID()
  assignedToId?: string | null;
}

export class PlatformSupportTicketsQueryDto {
  @ApiPropertyOptional({ example: 1, minimum: 1 })
  @IsOptional()
  page?: number;

  @ApiPropertyOptional({ example: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  limit?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(180)
  search?: string;

  @ApiPropertyOptional({ enum: SupportTicketStatus })
  @IsOptional()
  @IsEnum(SupportTicketStatus)
  status?: SupportTicketStatus;

  @ApiPropertyOptional({ enum: SupportTicketPriority })
  @IsOptional()
  @IsEnum(SupportTicketPriority)
  priority?: SupportTicketPriority;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  category?: string;
}
export class CreatePlatformSupportMessageDto extends CreateSupportTicketMessageDto {
  @ApiPropertyOptional({
    default: false,
    description: 'When true, the message is visible only to platform administrators.',
  })
  @IsOptional()
  isInternal?: boolean;
}