import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { Request, Response } from "express";
import { randomBytes } from "node:crypto";
import { AuthService } from "./auth.service";
import {
  JwtAuthGuard as AuthGuard,
  AuthenticatedRequest,
} from "../../common/guards/jwt-auth.guard";
import { EmailDto } from "./dto/email.dto";
import { LoginDto } from "./dto/login.dto";
import { PasswordChangeDto, ResetPasswordDto } from "./dto/password.dto";
import { RegisterDto } from "./dto/register.dto";
import { VerifyEmailDto } from "./dto/token.dto";
import { ApiResponse } from "@nestjs/swagger";

const refreshCookie = "naila_refresh";
const readCookie = (request: Request, name: string): string | undefined =>
  request.headers.cookie
    ?.split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`))
    ?.slice(name.length + 1);
const setRefresh = (response: Response, value: string) =>
  response.setHeader("Set-Cookie", [
    `${refreshCookie}=${encodeURIComponent(value)}; Path=/api/v1/auth; HttpOnly; Secure; SameSite=Strict`,
    `naila_csrf=${randomBytes(24).toString("base64url")}; Path=/; Secure; SameSite=Strict`,
  ]);
const requireCsrf = (request: Request) => {
  const cookie = request.headers.cookie
    ?.split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith("naila_csrf="))
    ?.slice(11);
  if (!cookie || request.headers["x-csrf-token"] !== cookie)
    throw new ForbiddenException("csrf_invalid");
};

@Controller("api/v1/auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Post("register") @HttpCode(202) async register(@Body() body: RegisterDto) {
    await this.auth.register(body.email, body.password);
    return { accepted: true };
  }
  @Post("login")
  @ApiResponse({
    status: 201,
    schema: { type: "object", properties: { accessToken: { type: "string" } } },
  })
  async login(@Body() body: LoginDto, @Res({ passthrough: true }) response: Response) {
    const result = await this.auth.login(body.email, body.password);
    setRefresh(response, result.refreshToken);
    return { accessToken: result.accessToken };
  }
  @Post("email/verify") async verify(@Body() body: VerifyEmailDto) {
    await this.auth.verifyEmail(body.otp ?? body.token ?? "", body.email);
    return { verified: true };
  }
  @Post("email/resend") @HttpCode(202) async resend(@Body() body: EmailDto) {
    await this.auth.resendVerification(body.email);
    return { accepted: true };
  }
  @Post("password/forgot") @HttpCode(202) async forgot(@Body() body: EmailDto) {
    await this.auth.forgotPassword(body.email);
    return { accepted: true };
  }
  @Post("password/reset") async reset(@Body() body: ResetPasswordDto) {
    await this.auth.resetPassword(body.token, body.password);
    return { reset: true };
  }
  @Post("password/change") @UseGuards(AuthGuard) async change(
    @Req() request: AuthenticatedRequest,
    @Body() body: PasswordChangeDto,
  ) {
    await this.auth.changePassword(request.auth!.userId, body.currentPassword, body.password);
    return { changed: true };
  }
  @Post("refresh")
  @ApiResponse({
    status: 201,
    schema: { type: "object", properties: { accessToken: { type: "string" } } },
  })
  async refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    requireCsrf(request);
    const result = await this.auth.refresh(readCookie(request, refreshCookie) ?? "");
    setRefresh(response, result.refreshToken);
    return { accessToken: result.accessToken };
  }
  @Post("logout") @HttpCode(204) async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    requireCsrf(request);
    const userId = await this.userFromBearer(request);
    await this.auth.recordSecurityEvent(userId, "logout", "success");
    response.setHeader(
      "Set-Cookie",
      `${refreshCookie}=; Path=/api/v1/auth; Max-Age=0; HttpOnly; Secure; SameSite=Strict`,
    );
  }
  @Post("logout-all") @UseGuards(AuthGuard) @HttpCode(204) async logoutAll(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    requireCsrf(request);
    await this.auth.revokeAll(request.auth!.userId);
    await this.auth.recordSecurityEvent(request.auth!.userId, "logout_all", "success");
    response.setHeader(
      "Set-Cookie",
      `${refreshCookie}=; Path=/api/v1/auth; Max-Age=0; HttpOnly; Secure; SameSite=Strict`,
    );
  }
  @Get("sessions") @UseGuards(AuthGuard) async sessions(@Req() request: AuthenticatedRequest) {
    return this.auth.listSessions(request.auth!.userId);
  }
  @Delete("sessions/:sessionId") @UseGuards(AuthGuard) async revoke(
    @Req() request: AuthenticatedRequest,
    @Param("sessionId") sessionId: string,
  ) {
    await this.auth.revokeSession(request.auth!.userId, sessionId);
    return { revoked: true };
  }
  private async userFromBearer(request: Request): Promise<string | undefined> {
    const value = request.headers.authorization;
    if (!value?.startsWith("Bearer ")) return undefined;
    try {
      return (await this.auth.verifyAccessToken(value.slice(7))).userId;
    } catch {
      return undefined;
    }
  }
}

@Controller("api/v1")
export class MeController {
  constructor(private readonly auth: AuthService) {}
  @Get("me")
  @UseGuards(AuthGuard)
  @ApiResponse({
    status: 200,
    schema: { type: "object", properties: { id: { type: "string" }, status: { type: "string" } } },
  })
  async me(@Req() request: AuthenticatedRequest) {
    return this.auth.currentUser(request.auth!.userId);
  }
}
