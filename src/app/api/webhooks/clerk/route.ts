import { Webhook } from "svix";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { sendEmailAsync } from "@/lib/email";
import { getVerificationEmailHtml, getResetPasswordEmailHtml } from "@/components/email/templates";
import type { WebhookEvent } from "@clerk/nextjs/server";

interface EmailCreatedPayload {
  to_email_address: string;
  subject?: string;
  body?: string;
}

/**
 * API Route to handle Clerk webhook events securely.
 * This route listens to "email.created" events when default Clerk delivery is off,
 * extracts the verification code, and delivers it using branded React templates.
 */
export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  const headerPayload = await headers();
  const svix_id = headerPayload.get("svix-id");
  const svix_timestamp = headerPayload.get("svix-timestamp");
  const svix_signature = headerPayload.get("svix-signature");

  const body = await req.text();
  let evt: WebhookEvent;

  // Local development fallback
  if (!WEBHOOK_SECRET) {
    console.log("[Clerk Webhook] Warning: CLERK_WEBHOOK_SECRET is not configured. Bypassing signature verification.");
    try {
      evt = JSON.parse(body) as WebhookEvent;
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
  } else {
    if (!svix_id || !svix_timestamp || !svix_signature) {
      return NextResponse.json({ error: "Missing svix headers" }, { status: 400 });
    }

    const wh = new Webhook(WEBHOOK_SECRET);
    try {
      evt = wh.verify(body, {
        "svix-id": svix_id,
        "svix-timestamp": svix_timestamp,
        "svix-signature": svix_signature,
      }) as WebhookEvent;
    } catch (err) {
      console.error("[Clerk Webhook] Signature verification failed:", err);
      return NextResponse.json({ error: "Signature verification failed" }, { status: 400 });
    }
  }

  console.log(`[Clerk Webhook] Received event type: ${evt.type}`);

  if (evt.type === "email.created") {
    const data = evt.data as unknown as EmailCreatedPayload;
    const toEmail = data.to_email_address;
    const subject = data.subject || "";
    const emailBody = data.body || "";

    // Parse the 6-digit OTP code from Clerk's email body text
    const codeMatch = emailBody.match(/\b\d{6}\b/);
    const otpCode = codeMatch ? codeMatch[0] : null;

    let htmlContent = "";

    if (otpCode) {
      const isReset = subject.toLowerCase().includes("reset") || subject.toLowerCase().includes("password");
      if (isReset) {
        console.log(`[Clerk Webhook] Dispatching ResetPasswordEmail template to ${toEmail} with code ${otpCode}`);
        htmlContent = getResetPasswordEmailHtml(otpCode);
      } else {
        console.log(`[Clerk Webhook] Dispatching VerificationEmail template to ${toEmail} with code ${otpCode}`);
        htmlContent = getVerificationEmailHtml(otpCode);
      }
    } else {
      console.warn("[Clerk Webhook] Could not parse 6-digit OTP code. Falling back to default raw body.");
      htmlContent = emailBody;
    }

    // Send the email asynchronously using our email utility
    sendEmailAsync({
      to: toEmail,
      subject: subject,
      html: htmlContent,
    });
  }

  return NextResponse.json({ success: true });
}
