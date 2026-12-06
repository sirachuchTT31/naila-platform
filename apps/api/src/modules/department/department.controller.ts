import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ApiResponse, ApiTags } from "@nestjs/swagger";
import { AuthenticatedRequest, JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CreateDepartmentDto } from "./dto/create-department.dto";
import { ListDepartmentDto } from "./dto/list-department.dto";
import { UpdateDepartmentDto } from "./dto/update-department.dto";
import { DepartmentService } from "./department.service";
import { DepartmentDto, DepartmentPageDto } from "./dto/department.dto";

@ApiTags("departments")
@Controller("api/v1/organizations/:organizationId/departments")
@UseGuards(JwtAuthGuard)
export class DepartmentController {
  constructor(private readonly departments: DepartmentService) {}
  @Get() @ApiResponse({ status: 200, type: DepartmentPageDto }) list(
    @Req() req: AuthenticatedRequest,
    @Param("organizationId") organizationId: string,
    @Query() query: ListDepartmentDto,
  ) {
    return this.departments.list(req.auth!.userId, organizationId, query);
  }
  @Post() @ApiResponse({ status: 201, type: DepartmentDto }) create(
    @Req() req: AuthenticatedRequest,
    @Param("organizationId") organizationId: string,
    @Body() body: CreateDepartmentDto,
  ) {
    return this.departments.create(req.auth!.userId, organizationId, body);
  }
  @Get(":departmentId") @ApiResponse({ status: 200, type: DepartmentDto }) detail(
    @Req() req: AuthenticatedRequest,
    @Param("organizationId") organizationId: string,
    @Param("departmentId") departmentId: string,
  ) {
    return this.departments.detail(req.auth!.userId, organizationId, departmentId);
  }
  @Patch(":departmentId") @ApiResponse({ status: 200, type: DepartmentDto }) update(
    @Req() req: AuthenticatedRequest,
    @Param("organizationId") organizationId: string,
    @Param("departmentId") departmentId: string,
    @Body() body: UpdateDepartmentDto,
  ) {
    return this.departments.update(req.auth!.userId, organizationId, departmentId, body);
  }
}
