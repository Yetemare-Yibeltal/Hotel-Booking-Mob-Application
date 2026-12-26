import { Body, Controller, Get, HttpCode, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import type { AuthUser } from './auth.types';
import { CurrentUser } from './current-user.decorator';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { JwtAuthGuard } from './jwt-auth.guard';

const STRICT_LIMIT = { default: { limit: 10, ttl: 60_000 } };
const PASSWORD_RESET_LIMIT = { default: { limit: 5, ttl: 60_000 } };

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

  @Post('forgot-password')
  @HttpCode(200)
  @Throttle(PASSWORD_RESET_LIMIT)
  @ApiOperation({ summary: 'Request a password reset email' })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgotPassword(dto);
  }

  @Post('reset-password')
  @HttpCode(200)
  @Throttle(PASSWORD_RESET_LIMIT)
  @ApiOperation({ summary: 'Reset password using a one-time email token' })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto);
  }

  @Post('refresh')
  @HttpCode(200)
  @Throttle(STRICT_LIMIT)
  @ApiOperation({
    summary: 'Exchange a refresh token for new tokens (rotation)',
  })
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

  @Patch("me")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Update the logged-in account profile" })
  updateMe(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.auth.updateProfile(user.id, dto);
  }
}
