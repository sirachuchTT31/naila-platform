import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiResponse, ApiTags } from "@nestjs/swagger";
import { AuthenticatedRequest, JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CreateEmployeeDto } from "./dto/create-employee.dto";
import { EmployeeDto, EmployeePageDto } from "./dto/employee.dto";
import { ListEmployeeDto } from "./dto/list-employee.dto";
import { UpdateEmployeeDto } from "./dto/update-employee.dto";
import { EmployeeService } from "./employee.service";
@ApiTags("employees")
@Controller("api/v1/organizations/:organizationId/employees")
@UseGuards(JwtAuthGuard)
export class EmployeeController {
  constructor(private readonly employees: EmployeeService) {}
  @Get() @ApiResponse({ status: 200, type: EmployeePageDto }) list(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId") o: string,
    @Query() q: ListEmployeeDto,
  ) {
    return this.employees.list(r.auth!.userId, o, q);
  }
  @Post() @ApiResponse({ status: 201, type: EmployeeDto }) create(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId") o: string,
    @Body() b: CreateEmployeeDto,
  ) {
    return this.employees.create(r.auth!.userId, o, b as unknown as Record<string, unknown>);
  }
  @Get(":employeeId") @ApiResponse({ status: 200, type: EmployeeDto }) detail(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId") o: string,
    @Param("employeeId") e: string,
  ) {
    return this.employees.detail(r.auth!.userId, o, e);
  }
  @Patch(":employeeId") @ApiResponse({ status: 200, type: EmployeeDto }) update(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId") o: string,
    @Param("employeeId") e: string,
    @Body() b: UpdateEmployeeDto,
  ) {
    return this.employees.update(r.auth!.userId, o, e, b as unknown as Record<string, unknown>);
  }
  @Delete(":employeeId")
  @HttpCode(204)
  @ApiResponse({ status: 204, description: "Employee removed from this organization" })
  remove(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId") o: string,
    @Param("employeeId") e: string,
  ) {
    return this.employees.remove(r.auth!.userId, o, e);
  }
}
