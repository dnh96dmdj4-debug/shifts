import { emailSchema } from "@/lib/validation/auth";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export async function sendEmail(input: SendEmailInput): Promise<void> {
  const parsedEmail = emailSchema.safeParse(input.to);
  if (!parsedEmail.success) {
    throw new Error("Invalid recipient email");
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL ?? "Rota <onboarding@resend.dev>";

  if (!apiKey) {
    // Local development without Resend configured: no email is sent.
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [parsedEmail.data],
      subject: input.subject,
      html: input.html,
      text: input.text,
    }),
  });

  if (!res.ok) {
    throw new Error(`Resend request failed with status ${res.status}`);
  }
}
