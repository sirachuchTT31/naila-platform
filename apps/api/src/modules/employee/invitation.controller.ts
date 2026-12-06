import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { ApiResponse, ApiTags } from "@nestjs/swagger";
import { AuthenticatedRequest, JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CreateInvitationDto } from "./dto/create-invitation.dto";
import { InvitationDto } from "./dto/invitation.dto";
import { InvitationService } from "./invitation.service";
@ApiTags("employee-invitations")
@Controller("api/v1/organizations/:organizationId/employee-invitations")
@UseGuards(JwtAuthGuard)
export class InvitationController {
  constructor(private readonly invitations: InvitationService) {}
  @Post() @ApiResponse({ status: 201, type: InvitationDto }) create(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId") o: string,
    @Body() b: CreateInvitationDto,
  ) {
    return this.invitations.create(r.auth!.userId, o, b.employeeId);
  }
  @Post(":employeeId/regenerate") regenerate(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId") o: string,
    @Param("employeeId") e: string,
  ) {
    return this.invitations.regenerate(r.auth!.userId, o, e);
  }
  @Get("employee/:employeeId") status(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId") o: string,
    @Param("employeeId") e: string,
  ) {
    return this.invitations.status(r.auth!.userId, o, e);
  }
  @Patch(":invitationId/revoke") revoke(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId") o: string,
    @Param("invitationId") i: string,
  ) {
    return this.invitations.revoke(r.auth!.userId, o, i);
  }
}
