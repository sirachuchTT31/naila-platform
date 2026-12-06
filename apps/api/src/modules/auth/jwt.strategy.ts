import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy as JwtStrategyBase } from "passport-jwt";
import { AuthService } from "./auth.service";

@Injectable()
export class JwtStrategy extends PassportStrategy(JwtStrategyBase, "jwt") {
  constructor(
    private readonly auth: AuthService,
    config: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.getOrThrow<string>("AUTH_JWT_SECRET"),
    });
  }
  async validate(payload: {
    sub?: string;
    sid?: string;
  }): Promise<{ userId: string; sessionId: string }> {
    if (!payload.sub || !payload.sid) throw new UnauthorizedException();
    return this.auth.verifyAccessTokenFromClaims(payload.sub, payload.sid);
  }
}
