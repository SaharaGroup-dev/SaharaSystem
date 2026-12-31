import { Controller, Get, Header, HttpException } from '@nestjs/common'
import { query } from './server/db'

@Controller('health')
export class HealthController {
  @Get()
  @Header('Cache-Control', 'no-store')
  async getHealth() {
    try {
      await query('SELECT rev FROM clock WHERE id=1')
      return { status: 'ok' }
    } catch {
      throw new HttpException({ status: 'database' }, 503)
    }
  }
}
