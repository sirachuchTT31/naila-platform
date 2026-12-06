import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { Request } from "express";
import { AuthService } from "../../modules/auth/auth.service";

export type AuthenticatedRequest = Request & { auth?: { userId: string; sessionId: string } };
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const value = request.headers.authorization;
    if (!value?.startsWith("Bearer ")) throw new UnauthorizedException();
    try {
      request.auth = await this.auth.verifyAccessToken(value.slice(7));
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}
