import { Resend } from "resend";
import { after } from "next/server";

const resendApiKey = process.env.RESEND_API_KEY;
if (!resendApiKey) {
  console.warn("[Email Service] RESEND_API_KEY is not configured. Email delivery will be disabled.");
}
let resendClient: Resend | null = null;
function getResend(): Resend | null {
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
 * Sends an email asynchronously after the HTTP response has been sent to the client.
 * Falls back gracefully to standard promise-based dispatch if called outside of a request context.
 */
export function sendEmailAsync(params: SendEmailParams): void {
  const resend = getResend();
  if (!resend) {
    console.warn(`[Email Service] Skipping email to ${params.to} (RESEND_API_KEY not set).`);
    return;
  }

  const fromEmail = params.from || "CareerOS <onboarding@resend.dev>";

  try {
    after(async () => {
      console.log(`[Email Service] Dispatching email to ${params.to} with subject "${params.subject}"...`);
      const { data, error } = await resend.emails.send({
        from: fromEmail,
        to: params.to,
        subject: params.subject,
        html: params.html,
      });

      if (error) {
        console.error("[Email Service] Delivery failed:", error);
      } else {
        console.log("[Email Service] Delivery succeeded. ID:", data?.id);
      }
    });
  } catch {
    // Fallback if triggered outside request context (e.g. background job, test suite, CLI)
    resend.emails.send({
      from: fromEmail,
      to: params.to,
      subject: params.subject,
      html: params.html,
    })
    .then(({ data, error }) => {
      if (error) {
        console.error("[Email Service Fallback] Delivery failed:", error);
      } else {
        console.log("[Email Service Fallback] Delivery succeeded. ID:", data?.id);
      }
    })
    .catch((err) => {
      console.error("[Email Service Fallback] Execution error:", err);
    });
  }
}
