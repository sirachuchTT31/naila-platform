import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString, Length } from "class-validator";

export class CreateOrganizationDto {
  @ApiProperty()
  @IsString()
  @Length(1, 160)
  name!: string;

  @ApiPropertyOptional({ default: "Asia/Bangkok" })
  @IsOptional()
  @IsString()
  @Length(1, 64)
  timezone?: string;
}
