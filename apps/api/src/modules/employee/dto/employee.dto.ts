import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
export class EmployeeDto {
  @ApiProperty() id!: string;
  @ApiProperty() organizationId!: string;
  @ApiProperty() employeeCode!: string;
  @ApiPropertyOptional() firstName!: string | null;
  @ApiPropertyOptional() lastName!: string | null;
  @ApiPropertyOptional() displayName!: string | null;
  @ApiPropertyOptional() email!: string | null;
  @ApiPropertyOptional() departmentId!: string | null;
  @ApiPropertyOptional() jobTitle!: string | null;
  @ApiPropertyOptional() employmentStartDate!: Date | null;
  @ApiPropertyOptional() employmentEndDate!: Date | null;
  @ApiPropertyOptional() membershipId!: string | null;
  @ApiPropertyOptional() invitationStatus?: string | null;
  @ApiPropertyOptional() invitationId?: string | null;
  @ApiPropertyOptional() invitationExpiresAt?: Date | null;
  @ApiProperty() status!: string;
  @ApiProperty() createdAt!: Date;
  @ApiProperty() updatedAt!: Date;
}
export class EmployeePageDto {
  @ApiProperty({ type: EmployeeDto, isArray: true }) items!: EmployeeDto[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() total!: number;
  @ApiProperty() totalPages!: number;
}
