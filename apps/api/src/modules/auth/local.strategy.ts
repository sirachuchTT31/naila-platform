import { Injectable } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy as LocalStrategyBase } from "passport-local";
import { AuthService } from "./auth.service";

@Injectable()
export class LocalStrategy extends PassportStrategy(LocalStrategyBase, "local") {
  constructor(private readonly auth: AuthService) {
    super({ usernameField: "email" });
  }
  async validate(email: string, password: string): Promise<{ userId: string }> {
    const result = await this.auth.login(email, password);
    return { userId: result.sessionId };
  }
}
