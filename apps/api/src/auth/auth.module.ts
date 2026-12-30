import {
  Body, Controller, Get, HttpCode, Module, NotFoundException, Param, Post, Query, Req, Res,
  UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { AccessService, AdminGuard, AuthOriginGuard, requireBusinessAccess, SessionGuard, type AuthRequest } from './access';
import { Administration } from './administration';
import { AuthStore } from './auth-store';
import { IdentityService } from './identity';
import { AuthLimits, clearSession, isDemo, writeSession } from './security';

@Controller('auth')
@UseGuards(AuthOriginGuard)
class AuthController {
  constructor(private readonly access: AccessService, private readonly identity: IdentityService) {}

  @Post('login')
  @HttpCode(200)
  async login(@Body() body: unknown, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const { user, value } = await this.access.login(body, request.ip ?? 'local', request.get('User-Agent'));
    writeSession(response, value);
    return user;
  }

  @Get('session')
  async session(@Req() request: Request) {
    return (await this.access.authenticate(request)).user;
  }

  @Post('logout')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  async logout(@Req() request: AuthRequest, @Res({ passthrough: true }) response: Response) {
    await this.access.logout(request.principal);
    clearSession(response);
  }

  @Post('initial-password/claim')
  @HttpCode(200)
  claim(@Body() body: unknown, @Req() request: Request) {
    return this.identity.claim(body, request.ip ?? 'local');
  }

  @Post('recovery')
  @HttpCode(202)
  recovery(@Body() body: unknown, @Req() request: Request) {
    return this.identity.startRecovery(body, request.ip ?? 'local');
  }

  @Post('recovery/help')
  @HttpCode(202)
  help(@Body() body: unknown, @Req() request: Request) {
    return this.identity.requestHelp(body, request.ip ?? 'local');
  }

  @Post('recovery/reset')
  @HttpCode(200)
  reset(@Body() body: unknown, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    return this.identity.reset(body, request.ip ?? 'local').then((result) => {
      clearSession(response);
      return result;
    });
  }
}

@Controller('account')
@UseGuards(AuthOriginGuard, SessionGuard)
class AccountController {
  constructor(private readonly identity: IdentityService) {}

  @Get('photo')
  async photo(@Req() request: AuthRequest, @Res() response: Response) {
    const bytes = await this.identity.getPhoto(request.principal);
    response.type('image/jpeg').setHeader('X-Content-Type-Options', 'nosniff').send(bytes);
  }

  @Post('photo')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 0 } }))
  upload(@UploadedFile() file: { buffer: Buffer; mimetype: string } | undefined, @Req() request: AuthRequest) {
    return this.identity.photo(file, request.principal);
  }

  @Post('email/code')
  @HttpCode(202)
  emailCode(@Body() body: unknown, @Req() request: AuthRequest) {
    return this.identity.startEmail(body, request.principal);
  }

  @Post('email/confirm')
  @HttpCode(200)
  async emailConfirm(@Body() body: unknown, @Req() request: AuthRequest, @Res({ passthrough: true }) response: Response) {
    const result = await this.identity.confirmEmail(body, request.principal);
    if (result.sessionEnded) clearSession(response);
    return result;
  }

  @Post('demo-operation/:accountId')
  @HttpCode(200)
  demo(@Param('accountId') id: string, @Req() request: AuthRequest) {
    if (!isDemo()) throw new NotFoundException();
    requireBusinessAccess(request.principal, 'DEMO_OPERATION', id);
    return { ok: true };
  }
}

@Controller('admin')
@UseGuards(AuthOriginGuard, SessionGuard, AdminGuard)
class AdminController {
  constructor(private readonly administration: Administration) {}

  @Get('accounts')
  accounts(@Query('q') query?: string, @Query('page') page?: string) {
    return this.administration.accounts(typeof query === 'string' ? query : undefined, typeof page === 'string' ? page : undefined);
  }

  @Post('accounts')
  create(@Body() body: unknown, @Req() request: AuthRequest) {
    return this.administration.create(body, request.principal);
  }

  @Post('accounts/:id/status')
  @HttpCode(200)
  status(@Param('id') id: string, @Body() body: unknown, @Req() request: AuthRequest) {
    return this.administration.status(id, body, request.principal);
  }

  @Post('accounts/:id/initial-link')
  @HttpCode(200)
  link(@Param('id') id: string, @Req() request: AuthRequest) {
    return this.administration.initialLink(id, request.principal);
  }

  @Post('accounts/:id/role')
  @HttpCode(200)
  role(@Param('id') id: string, @Body() body: unknown, @Req() request: AuthRequest) {
    return this.administration.assignRole(id, body, request.principal);
  }

  @Post('accounts/:id/permission')
  @HttpCode(200)
  permission(@Param('id') id: string, @Body() body: unknown, @Req() request: AuthRequest) {
    return this.administration.grantPermission(id, body, request.principal);
  }

  @Get('accounts/:id/history')
  history(@Param('id') id: string) {
    return this.administration.history(id);
  }

  @Get('recovery')
  queue() {
    return this.administration.queue();
  }

  @Post('recovery/:id/review')
  @HttpCode(200)
  review(@Param('id') id: string, @Body() body: unknown, @Req() request: AuthRequest) {
    return this.administration.review(id, body, request.principal);
  }
}

@Module({
  controllers: [AuthController, AccountController, AdminController],
  providers: [AuthLimits, AuthStore, AccessService, IdentityService, Administration, AuthOriginGuard, SessionGuard, AdminGuard],
  exports: [AuthStore, AuthLimits, AccessService, AuthOriginGuard, SessionGuard],
})
export class AuthModule {}
