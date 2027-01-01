import { Resend } from "resend";
import { after } from "next/server";

let resendClient: Resend | null = null;
function getResend(): Resend | null {
  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) return null;
  if (!resendClient) {
    resendClient = new Resend(resendApiKey);
  }
  return resendClient;
}

interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  from?: string;
}

/**
 * Sends an email asynchronously after the HTTP response has been sent.
 * Falls back gracefully outside request contexts and avoids logging PII.
 */
export function sendEmailAsync(params: SendEmailParams): void {
  const resend = getResend();
  if (!resend) return;

  const fromEmail = params.from || "Proxima <onboarding@resend.dev>";

  const dispatch = async () => {
    const { error } = await resend.emails.send({
      from: fromEmail,
      to: params.to,
      subject: params.subject,
      html: params.html,
    });
    if (error) {
      console.error("[Email] Delivery failed:", error.name || "unknown");
    }
  };

  try {
    after(dispatch);
  } catch {
    void dispatch().catch(() => {
      console.error("[Email] Fallback delivery failed.");
    });
  }
}
