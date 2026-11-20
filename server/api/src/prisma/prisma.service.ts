import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '../generated/prisma';
import type { Env } from '../config/env.validation';

const CONNECT_ATTEMPTS = 3;
const RETRY_DELAY_MS = 5000;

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
  private readonly logger = new Logger(PrismaService.name);

  constructor(config: ConfigService<Env, true>) {
    const url = config.get('DATABASE_URL', { infer: true });
    super({ datasourceUrl: url });
    this.logger.log(`Database host: ${hostOf(url)}`);
  }

  // A sleeping or distant database can need a few seconds, so the first connection is retried.
  async onModuleInit(): Promise<void> {
    for (let attempt = 1; attempt <= CONNECT_ATTEMPTS; attempt++) {
      try {
        await this.$connect();
        this.logger.log('Database connected');
        return;
      } catch (error) {
        if (attempt === CONNECT_ATTEMPTS) {
          throw error;
        }
        this.logger.warn(
          `Database connection attempt ${attempt} of ${CONNECT_ATTEMPTS} failed, retrying in 5 seconds`,
        );
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
