declare module "nodemailer" {
  export type Transporter = {
    sendMail(options: {
      from: string;
      to: string;
      subject: string;
      html: string;
      text: string;
    }): Promise<unknown>;
  };

  export function createTransport(options: {
    host: string;
    port: number;
    secure: boolean;
    requireTLS: boolean;
    tls: { rejectUnauthorized: boolean };
    auth: { user: string; pass: string };
  }): Transporter;
}
