import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { EmailModule } from "../email/email.module";
import { EmployeeController } from "./employee.controller";
import { InvitationController } from "./invitation.controller";
import { PublicInvitationController } from "./public-invitation.controller";
import { InvitationService } from "./invitation.service";
import { EmployeeService } from "./employee.service";
@Module({
  imports: [AuthModule, EmailModule],
  controllers: [EmployeeController, InvitationController, PublicInvitationController],
  providers: [EmployeeService, InvitationService],
})
export class EmployeeModule {}
