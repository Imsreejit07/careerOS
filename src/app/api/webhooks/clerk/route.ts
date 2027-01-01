import { Webhook } from "svix";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { sendEmailAsync } from "@/lib/email";
import {
  getVerificationEmailHtml,
  getResetPasswordEmailHtml,
} from "@/components/email/templates";
import type { WebhookEvent } from "@clerk/nextjs/server";

interface EmailCreatedPayload {
  to_email_address?: string;
  subject?: string;
  body?: string;
}

/**
 * Handles Clerk webhook events securely with mandatory Svix signature verification.
 * Fails closed when CLERK_WEBHOOK_SECRET is not configured and never logs OTP codes.
 */
export async function POST(req: Request) {
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Webhook endpoint is not configured." },
      { status: 503 }
    );
  }

  const headerPayload = await headers();
  const svixId = headerPayload.get("svix-id");
  const svixTimestamp = headerPayload.get("svix-timestamp");
  const svixSignature = headerPayload.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json({ error: "Missing webhook signature headers." }, { status: 400 });
  }

  const body = await req.text();
  let evt: WebhookEvent;

  try {
    const wh = new Webhook(webhookSecret);
    evt = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as WebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  if (evt.type === "email.created") {
    const data = evt.data as unknown as EmailCreatedPayload;
    const toEmail = data.to_email_address;
    if (!toEmail || !toEmail.includes("@")) {
      return NextResponse.json({ error: "Invalid recipient." }, { status: 400 });
    }

    const subject = (data.subject || "Proxima Notification").slice(0, 200);
    const emailBody = data.body || "";

    const codeMatch = emailBody.match(/\b\d{6}\b/);
    const otpCode = codeMatch ? codeMatch[0] : null;

    if (!otpCode) {
      return NextResponse.json({ success: true, skipped: true });
    }

    const isReset =
      subject.toLowerCase().includes("reset") ||
      subject.toLowerCase().includes("password");
    const htmlContent = isReset
      ? getResetPasswordEmailHtml(otpCode)
      : getVerificationEmailHtml(otpCode);

    sendEmailAsync({
      to: toEmail,
      subject,
      html: htmlContent,
    });
  }

  return NextResponse.json({ success: true });
}
