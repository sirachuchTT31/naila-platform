import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsOptional, IsString, Length, Matches } from "class-validator";

export class CreateDepartmentDto {
  @ApiProperty({ minLength: 1, maxLength: 64, example: "HR" })
  @Transform(({ value }) => (typeof value === "string" ? value.trim().toUpperCase() : value))
  @IsString()
  @Length(1, 64)
  @Matches(/^[A-Z0-9_-]+$/)
  code!: string;

  @ApiProperty({ maxLength: 160 })
  @IsString()
  @Length(1, 160)
  name!: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  description?: string;
}
