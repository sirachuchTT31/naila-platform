import { PartialType, ApiHideProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEmpty, IsIn, IsOptional } from "class-validator";
import { CreateEmployeeDto } from "./create-employee.dto";
export class UpdateEmployeeDto extends PartialType(CreateEmployeeDto) {
  @ApiHideProperty()
  @IsOptional()
  @IsEmpty({ message: "employee_code_immutable" })
  override employeeCode?: never;
  @ApiPropertyOptional({ enum: ["active", "inactive", "terminated"] })
  @IsOptional()
  @IsIn(["active", "inactive", "terminated"])
  status?: string;
}
