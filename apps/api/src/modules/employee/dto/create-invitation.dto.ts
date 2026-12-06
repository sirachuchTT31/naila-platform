import { ApiProperty } from "@nestjs/swagger";
import { IsUUID } from "class-validator";
export class CreateInvitationDto {
  @ApiProperty() @IsUUID() employeeId!: string;
}
