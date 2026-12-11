import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({
    description: 'One-time password reset token received by email',
    example: 'secure-random-reset-token',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(32)
  @MaxLength(200)
  token!: string;

  @ApiProperty({
    description: 'New account password',
    minLength: 8,
    maxLength: 72,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(72)
  password!: string;
}
