import { generateResetPasswordToken } from "@/lib/session";
import { Resend } from "resend";

// I HAD TO BUY A DOMAIN FOR THIS. JUST BECAUSE I WANTED THIS TO HAVE PROPER STANDARDS.
// #Free_port_25_Paltel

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
  const resetPasswordUrl = `http://localhost:3000/api/authentication/reset-password?token=${resetPasswordToken}`;
  const emailContent = `Click <a href="${resetPasswordUrl}">here</a> to reset your password`;
  const response = await sendEmail(email, "Reset Password", emailContent);
  console.log(response);
  return response;
}
