import { Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AuthenticatedRequest, JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { InvitationService } from "./invitation.service";
@ApiTags("invitations")
@Controller("api/v1/invitations")
export class PublicInvitationController {
  constructor(private readonly invitations: InvitationService) {}
  @Get(":token") validate(@Param("token") token: string) {
    return this.invitations.validate(token);
  }
  @Post(":token/accept") @UseGuards(JwtAuthGuard) accept(
    @Req() r: AuthenticatedRequest,
    @Param("token") token: string,
  ) {
    return this.invitations.accept(r.auth!.userId, token);
  }
}
