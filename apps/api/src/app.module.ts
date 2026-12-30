import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health.controller';

// Identitas pra-migrasi hanya untuk regresi pada database sintetis yang terpisah.
const target = URL.parse(process.env.AUTH_TEST_DATABASE_URL ?? '');
const regression = process.env.NODE_ENV === 'test' && target?.hostname === '127.0.0.1'
  && target.port === '13306' && /^\/ara_v11_auth_\d+$/.test(target.pathname);
@Module({ imports: regression ? [AuthModule] : [], controllers: [HealthController] })
export class AppModule {}
