import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Handlebars from "handlebars";
import nodemailer, { type Transporter } from "nodemailer";
import envConfig from "../../../config/envConfig.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE_PATH = path.resolve(__dirname, "../templates/verify-email.hbs");

let compiledTemplate: Handlebars.TemplateDelegate | null = null;
let transporter: Transporter | null = null;

const getVerifyTemplate = (): Handlebars.TemplateDelegate => {
  if (!compiledTemplate) {
    const source = fs.readFileSync(TEMPLATE_PATH, "utf8");
    compiledTemplate = Handlebars.compile(source);
  }
  return compiledTemplate;
};

export const isEmailVerificationEnabled = (): boolean => {
  return Boolean(envConfig.GOOGLE_APP_GMAIL && envConfig.GOOGLE_APP_PASSWORD);
};

const getTransporter = (): Transporter => {
  if (!isEmailVerificationEnabled()) {
    throw new Error("Gmail SMTP credentials are not configured");
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: envConfig.GOOGLE_APP_GMAIL,
        pass: envConfig.GOOGLE_APP_PASSWORD,
      },
    });
  }
  return transporter;
};

export const sendVerificationLinkEmail = async (params: {
  to: string;
  name: string;
  verifyUrl: string;
  expiresMinutes?: number;
}): Promise<void> => {
  const expiresMinutes = params.expiresMinutes ?? 15;
  const html = getVerifyTemplate()({
    name: params.name,
    verifyUrl: params.verifyUrl,
    expiresMinutes,
    year: new Date().getFullYear(),
  });

  await getTransporter().sendMail({
    from: `"Cosmium" <${envConfig.GOOGLE_APP_GMAIL}>`,
    to: params.to,
    subject: "Verify your Cosmium account",
    text: `Hi ${params.name},\n\nClick the link below to verify your Cosmium account (expires in ${expiresMinutes} minutes):\n\n${params.verifyUrl}\n`,
    html,
  });
};

export const sendPasswordResetEmail = async (email: string, resetUrl: string): Promise<void> => {
  await getTransporter().sendMail({
    from: `"Cosmium" <${envConfig.GOOGLE_APP_GMAIL}>`,
    to: email,
    subject: "Reset your Cosmium password",
    text: `We received a request to reset your password.\n\nOpen this link within 15 minutes:\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
  });
};
