export type EmailPurpose = "verification" | "password-reset" | "invitation";

export type EmailMessage = {
  to: string;
  purpose: EmailPurpose;
  token: string;
  url?: string;
  organizationName?: string;
};

export interface EmailProvider {
  send(message: EmailMessage): Promise<void>;
}

export interface AuthEmailSender {
  send(message: EmailMessage): Promise<void>;
}
