import { ApiProperty } from "@nestjs/swagger";

export class OrganizationSummaryDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() timezone!: string;
  @ApiProperty() status!: string;
  @ApiProperty({ type: [String] }) roleKeys!: string[];
}
