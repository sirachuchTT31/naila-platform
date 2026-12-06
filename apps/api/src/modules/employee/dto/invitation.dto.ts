import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
export class InvitationDto {
  @ApiProperty() id!: string;
  @ApiProperty() organizationId!: string;
  @ApiProperty() employeeId!: string;
  @ApiProperty() status!: string;
  @ApiProperty() expiresAt!: Date;
  @ApiPropertyOptional() acceptedAt!: Date | null;
  @ApiPropertyOptional() revokedAt!: Date | null;
  @ApiPropertyOptional() invitationUrl?: string;
}
