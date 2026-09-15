import nodemailer from "nodemailer";

type PasswordResetEmailInput = {
  email: string;
  name: string;
  url: string;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => {
    const entities: Record<string, string> = {
      "'": "&#039;",
      '"': "&quot;",
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
    };

    return entities[character] ?? character;
  });
}

function getSmtpPort() {
  const value = Number(process.env.SMTP_PORT ?? 1025);

  if (!Number.isInteger(value) || value < 1 || value > 65_535) {
    throw new Error("SMTP_PORT must be an integer between 1 and 65535");
  }

  return value;
}

function getSmtpAuth() {
  const user = process.env.SMTP_USERNAME?.trim();
  const pass = process.env.SMTP_PASSWORD;

  if (Boolean(user) !== Boolean(pass)) {
    throw new Error("SMTP_USERNAME and SMTP_PASSWORD must be configured together");
  }

  return user && pass ? { pass, user } : undefined;
}

export async function sendPasswordResetEmail(input: PasswordResetEmailInput) {
  const transport = nodemailer.createTransport({
    auth: getSmtpAuth(),
    host: process.env.SMTP_HOST?.trim() || "127.0.0.1",
    port: getSmtpPort(),
    secure: process.env.SMTP_SECURE === "true",
  });
  const name = input.name.trim() || "there";
  const safeName = escapeHtml(name);
  const safeResetUrl = escapeHtml(input.url);

  await transport.sendMail({
    from: process.env.SMTP_FROM?.trim() || "Nia <noreply@nia.local>",
    html: `<p>Hello ${safeName},</p><p>Use the link below to reset your Nia password. This link expires in 30 minutes and can only be used once.</p><p><a href="${safeResetUrl}">Reset your password</a></p><p>If you did not request this, you can safely ignore this email.</p>`,
    subject: "Reset your Nia password",
    text: `Hello ${name},\n\nReset your Nia password using this link:\n${input.url}\n\nThis link expires in 30 minutes and can only be used once. If you did not request this, you can safely ignore this email.`,
    to: input.email,
  });
}
