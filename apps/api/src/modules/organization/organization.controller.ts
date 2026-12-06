import { Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { ApiResponse, ApiTags } from "@nestjs/swagger";
import { AuthenticatedRequest, JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CreateOrganizationDto } from "./dto/create-organization.dto";
import { OrganizationService } from "./organization.service";
import { OrganizationSummaryDto } from "./dto/organization-summary.dto";

@ApiTags("organizations")
@Controller("api/v1/organizations")
@UseGuards(JwtAuthGuard)
export class OrganizationController {
  constructor(private readonly organizations: OrganizationService) {}

  @Post()
  @ApiResponse({ status: 201, type: OrganizationSummaryDto })
  create(@Req() request: AuthenticatedRequest, @Body() body: CreateOrganizationDto) {
    return this.organizations.create(request.auth!.userId, body);
  }

  @Get()
  @ApiResponse({ status: 200, type: OrganizationSummaryDto, isArray: true })
  list(@Req() request: AuthenticatedRequest) {
    return this.organizations.list(request.auth!.userId);
  }

  @Get(":organizationId")
  @ApiResponse({ status: 200, type: OrganizationSummaryDto })
  detail(@Req() request: AuthenticatedRequest, @Param("organizationId") organizationId: string) {
    return this.organizations.detail(request.auth!.userId, organizationId);
  }
}
