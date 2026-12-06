import { IsString, IsNotEmpty, Matches, ValidateIf, IsEmail } from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";

export class TokenDto {
  @IsString()
  @IsNotEmpty()
  token!: string;
}

export class VerifyEmailDto {
  @ApiPropertyOptional({ description: "Legacy verification link token" })
  @ValidateIf((value: VerifyEmailDto) => !value.email)
  @IsString()
  @IsNotEmpty()
  token?: string;
  @ApiPropertyOptional({ example: "person@example.com" })
  @ValidateIf((value: VerifyEmailDto) => !value.token)
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: "012345" })
  @ValidateIf((value: VerifyEmailDto) => !!value.email)
  @Matches(/^\d{6}$/)
  otp?: string;
}
