import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  IsDateString,
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
} from "class-validator";

export class CreateEmployeeDto {
  @ApiProperty()
  @Transform(({ value }) => (typeof value === "string" ? value.trim().toUpperCase() : value))
  @IsString()
  @Length(1, 64)
  @Matches(/^[A-Z0-9_-]+$/)
  employeeCode!: string;
  @ApiProperty() @IsString() @Length(1, 100) firstName!: string;
  @ApiProperty() @IsString() @Length(1, 100) lastName!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 160) displayName?: string;
  @ApiPropertyOptional() @IsOptional() @IsEmail() @Length(1, 320) email?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() departmentId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 160) jobTitle?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() employmentStartDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() employmentEndDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() membershipId?: string;
}
