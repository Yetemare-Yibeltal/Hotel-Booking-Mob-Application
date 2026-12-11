import { BadGatewayException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EmailService {
  constructor(private readonly configService: ConfigService) {}

  async sendPasswordResetEmail(
    recipient: string,
    webResetUrl: string,
    mobileResetUrl: string,
  ): Promise<void> {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    const sender = this.configService.get<string>('EMAIL_FROM');

    if (!apiKey || !sender) {
      throw new InternalServerErrorException('Email delivery is not configured.');
    }

    const safeWebResetUrl = this.escapeHtml(webResetUrl);
    const safeMobileResetUrl = this.escapeHtml(mobileResetUrl);

    const html = `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Reset your Grace Hotel password</title>
        </head>
        <body style="margin:0;padding:32px;background:#f4f6f8;font-family:Arial,sans-serif;color:#202938;">
          <div style="max-width:560px;margin:0 auto;padding:32px;background:#ffffff;border-radius:12px;">
            <h1 style="margin-top:0;color:#172554;">Grace Hotel</h1>

            <h2>Password reset request</h2>

            <p>
              We received a request to reset the password associated with
              your Grace Hotel account.
            </p>

            <p>
              Choose how you would like to reset your password.
              This link expires in 30 minutes and can only be used once.
            </p>

            <p style="margin:32px 0 16px;">
              <a
                href="${safeMobileResetUrl}"
                style="display:inline-block;padding:14px 24px;background:#172554;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;"
              >
                Open in Grace Hotel App
              </a>
            </p>

            <p style="margin:16px 0 32px;">
              <a
                href="${safeWebResetUrl}"
                style="color:#1d4ed8;font-weight:bold;text-decoration:underline;"
              >
                Reset password in your browser
              </a>
            </p>

            <p>
              If you did not request this change, you can safely ignore
              this email. Your password will remain unchanged.
            </p>

            <hr style="border:none;border-top:1px solid #e5e7eb;margin:28px 0;" />

            <p style="font-size:12px;color:#6b7280;">
              For your security, never share these links with anyone.
              <br />
              Grace Hotel Account Security
            </p>
          </div>
        </body>
      </html>
    `;

    const text = [
      'Grace Hotel - Password reset',
      '',
      'We received a request to reset your account password.',
      '',
      'Open in the Grace Hotel mobile app:',
      mobileResetUrl,
      '',
      'Or reset your password in a browser:',
      webResetUrl,
      '',
      'These links expire in 30 minutes and can only be used once.',
      'If you did not request this change, ignore this email.',
    ].join('\n');

    let response: Response;

    try {
      response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: sender,
          to: [recipient],
          subject: 'Reset your Grace Hotel password',
          html,
          text,
        }),
      });
    } catch {
      throw new BadGatewayException('The email provider could not be reached.');
    }

    if (!response.ok) {
      throw new BadGatewayException('The password reset email could not be delivered.');
    }
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };

      return entities[character];
    });
  }
}
