import { generateResetPasswordToken } from "@/lib/session";
import { Resend } from "resend";

// I HAD TO BUY A DOMAIN FOR THIS. JUST BECAUSE I WANTED THIS TO HAVE PROPER STANDARDS.
// #Free_port_25_Paltel

if (!process.env.RESEND_API_KEY) {
  throw new Error("RESEND_API_KEY environment variable is not set");
}
const resend = new Resend(process.env.RESEND_API_KEY);

async function sendEmail(email: string, subject: string, content: string) {
  const { data, error } = await resend.emails.send({
    from: "CircuitAI <onboarding@agharib.me>",
    to: email,
    subject: subject,
    html: content,
  });
  if (error) {
    throw new Error("Failed to send email: " + error.message);
  }
  return data;
}

export async function sendResetPasswordEmail(email: string) {
  if (!email) {
    throw new Error("Email is required");
  }

  const resetPasswordToken = await generateResetPasswordToken(email);
  const resetPasswordUrl = `http://localhost:3000/authentication/reset-password?token=${resetPasswordToken}`;

  const emailContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Reset Your Password</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 40px 0;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <!-- Header -->
              <tr>
                <td style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); padding: 40px 30px; text-align: center; border-radius: 8px 8px 0 0;">
                  <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 700;">CircuitAI</h1>
                  <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0; font-size: 14px;">Password Reset Request</p>
                </td>
              </tr>
              
              <!-- Content -->
              <tr>
                <td style="padding: 40px 30px;">
                  <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px; font-weight: 600;">Reset Your Password</h2>
                  <p style="color: #4b5563; margin: 0 0 24px 0; font-size: 16px; line-height: 1.6;">
                    We received a request to reset your password for your CircuitAI account. Click the button below to create a new password.
                  </p>
                  <p style="color: #4b5563; margin: 0 0 32px 0; font-size: 14px; line-height: 1.6;">
                    This link will expire in 1 hour for security reasons.
                  </p>
                  
                  <!-- CTA Button -->
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td align="center">
                        <a href="${resetPasswordUrl}" style="display: inline-block; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 6px rgba(59, 130, 246, 0.3);">
                          Reset Password
                        </a>
                      </td>
                    </tr>
                  </table>
                  
                  <p style="color: #9ca3af; margin: 32px 0 0 0; font-size: 13px; line-height: 1.6;">
                    If the button doesn't work, copy and paste this link into your browser:
                  </p>
                  <p style="color: #3b82f6; margin: 8px 0 0 0; font-size: 13px; word-break: break-all;">
                    <a href="${resetPasswordUrl}" style="color: #3b82f6; text-decoration: underline;">${resetPasswordUrl}</a>
                  </p>
                </td>
              </tr>
              
              <!-- Footer -->
              <tr>
                <td style="padding: 30px; background-color: #f9fafb; border-top: 1px solid #e5e7eb; border-radius: 0 0 8px 8px;">
                  <p style="color: #6b7280; margin: 0 0 12px 0; font-size: 13px; line-height: 1.6;">
                    If you didn't request this password reset, you can safely ignore this email. Your password will not be changed.
                  </p>
                  <p style="color: #9ca3af; margin: 16px 0 0 0; font-size: 12px; line-height: 1.6;">
                    This email was sent by CircuitAI. Please do not reply to this email.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const response = await sendEmail(
    email,
    "Reset Your CircuitAI Password",
    emailContent
  );
  console.log(response);
  return response;
}
