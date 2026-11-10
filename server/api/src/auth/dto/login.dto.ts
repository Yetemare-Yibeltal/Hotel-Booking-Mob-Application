import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: 'Email address or Ethiopian phone number',
    example: 'abebe@example.com',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(254)
  identifier: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password: string;
}
