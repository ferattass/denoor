import { ExecutionContext, SetMetadata, createParamDecorator } from '@nestjs/common';
import type { PlatformRole } from '@prisma/client';

/** Platform paneline giris yapmis DENOOR calisani */
export interface PlatformContext {
  userId: string;
  email: string;
  name: string;
  role: PlatformRole;
}

export const PLATFORM_PUBLIC_KEY = 'denoor:platform-public';
export const PLATFORM_ROLES_KEY = 'denoor:platform-roles';

/** Giris istemeyen platform ucu (yalnizca login) */
export const PlatformPublic = (): MethodDecorator & ClassDecorator =>
  SetMetadata(PLATFORM_PUBLIC_KEY, true);

/**
 * Ucu belirli platform rolleriyle sinirlar.
 * Ornek: kilit acma yalnizca OWNER; destek ekibi yalnizca bakar.
 */
export const RequirePlatformRole = (...roles: PlatformRole[]): MethodDecorator & ClassDecorator =>
  SetMetadata(PLATFORM_ROLES_KEY, roles);

export const CurrentPlatformUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): PlatformContext => {
    const request = context.switchToHttp().getRequest<{ platform?: PlatformContext }>();
    if (!request.platform) throw new Error('PlatformGuard calismadan CurrentPlatformUser kullanilamaz');
    return request.platform;
  },
);
