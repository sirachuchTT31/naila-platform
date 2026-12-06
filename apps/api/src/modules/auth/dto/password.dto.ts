import { IsNotEmpty, IsString, Length } from "class-validator";

export class PasswordDto {
  @IsString()
  @Length(10, 128)
  password!: string;
}

export class PasswordChangeDto extends PasswordDto {
  @IsString()
  currentPassword!: string;
}

export class ResetPasswordDto extends PasswordDto {
  @IsString()
  @IsNotEmpty()
  token!: string;
}
