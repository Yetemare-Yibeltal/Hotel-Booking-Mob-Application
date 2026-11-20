import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '../generated/prisma';
import type { Env } from '../config/env.validation';

// Shows only the host name (never the password) so a wrong connection string is easy to spot.
function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return 'unreadable DATABASE_URL';
  }
}

// One shared database connection for the whole API.
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(config: ConfigService<Env, true>) {
    const url = config.get('DATABASE_URL', { infer: true });
    super({ datasourceUrl: url });
    new Logger(PrismaService.name).log(`Database host: ${hostOf(url)}`);
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
