import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

export const GetUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request: Request & { user?: any } = ctx.switchToHttp().getRequest();
    const user = request.user;

    if (data) {
      return user?.[data];
    }

    return user;
  },
);

export const GetUserId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request: Request & { user?: any } = ctx.switchToHttp().getRequest();
    return request.user?.id;
  },
);

export const IsPublic = () => (target: any) => {
  Reflect.defineMetadata('isPublic', true, target);
};

export const Roles = (...roles: string[]) => (target: any) => {
  Reflect.defineMetadata('roles', roles, target);
};

export const RateLimit = (limit: number, window: number) => (target: any) => {
  Reflect.defineMetadata('rateLimit', { limit, window }, target);
};

export const Cacheable = (ttl: number) => (target: any) => {
  Reflect.defineMetadata('cacheable', ttl, target);
};
