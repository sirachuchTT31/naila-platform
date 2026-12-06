import { PartialType } from "@nestjs/swagger";
import { ApiPropertyOptional } from "@nestjs/swagger";
import { CreateDepartmentDto } from "./create-department.dto";
import { IsIn, IsOptional, IsString } from "class-validator";

export class UpdateDepartmentDto extends PartialType(CreateDepartmentDto) {
  @ApiPropertyOptional({ enum: ["active", "inactive"] })
  @IsOptional()
  @IsString()
  @IsIn(["active", "inactive"])
  status?: string;
}
