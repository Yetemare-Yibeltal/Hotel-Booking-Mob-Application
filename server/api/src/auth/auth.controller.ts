import { Body, Controller, Get, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import type { AuthUser } from './auth.types';
import { CurrentUser } from './current-user.decorator';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

// At most 10 attempts per minute per IP address on the sensitive routes.
const STRICT_LIMIT = { default: { limit: 10, ttl: 60_000 } };

// The device name shown in the session list is taken from the User-Agent header, if present.
function deviceOf(request: Request): string | undefined {
  return request.headers['user-agent']?.slice(0, 120);
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @Throttle(STRICT_LIMIT)
  @ApiOperation({ summary: 'Create a customer account' })
  register(@Body() dto: RegisterDto, @Req() request: Request) {
    return this.auth.register(dto, deviceOf(request));
  }

  @Post('login')
  @HttpCode(200)
  @Throttle(STRICT_LIMIT)
  @ApiOperation({ summary: 'Log in with email or phone' })
  login(@Body() dto: LoginDto, @Req() request: Request) {
    return this.auth.login(dto, deviceOf(request));
  }

  @Post('refresh')
  @HttpCode(200)
  @Throttle(STRICT_LIMIT)
  @ApiOperation({ summary: 'Exchange a refresh token for new tokens (rotation)' })
  refresh(@Body() dto: RefreshDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(200)
  @ApiOperation({ summary: 'End the session that owns this refresh token' })
  logout(@Body() dto: RefreshDto) {
    return this.auth.logout(dto.refreshToken);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the logged-in account' })
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }
}
