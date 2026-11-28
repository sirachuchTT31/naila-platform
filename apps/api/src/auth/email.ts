export interface AuthEmailMessage { to: string; purpose: "verification" | "password-reset"; token: string }

export interface AuthEmailSender { send(message: AuthEmailMessage): Promise<void> }

export class DevelopmentEmailSender implements AuthEmailSender {
  readonly messages: AuthEmailMessage[] = [];
  async send(message: AuthEmailMessage): Promise<void> {
    if (process.env.NODE_ENV === "production" || process.env.AUTH_EMAIL_PROVIDER !== "development") {
      throw new Error("development email sender is disabled");
    }
    this.messages.push(message);
  }
}
