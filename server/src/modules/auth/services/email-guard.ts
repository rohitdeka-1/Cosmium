import { resolveMx } from "node:dns/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const disposableList = require("disposable-email-domains") as string[];
const wildcardList = require("disposable-email-domains/wildcard.json") as string[];

export class BlockedEmailError extends Error {}

const BLOCKED_DOMAINS = new Set<string>([
  ...disposableList.map((d) => d.toLowerCase()),
  ...wildcardList.map((d) => d.toLowerCase()),
  // Proton Mail & Proton Pass aliases
  "proton.me",
  "protonmail.com",
  "protonmail.ch",
  "pm.me",
  "passmail.net",
  "passmail.com",
  "passinbox.com",
  "passfwd.com",
  // Tuta / Tutanota
  "tuta.com",
  "tuta.io",
  "tutanota.com",
  "tutanota.de",
  "tutamail.com",
  "keemail.me",
  // Email alias & privacy relay services
  "duck.com",
  "mozmail.com",
  "relay.firefox.com",
  "simplelogin.com",
  "simplelogin.io",
  "simplelogin.co",
  "slmail.me",
  "aleeas.com",
  "dralias.com",
  "anonaddy.com",
  "anonaddy.me",
  "addy.io",
  "privaterelay.appleid.com",
  // Popular temp-mail services
  "guerrillamail.com",
  "guerrillamail.net",
  "guerrillamail.org",
  "guerrillamail.biz",
  "guerrillamail.de",
  "guerrillamailblock.com",
  "sharklasers.com",
  "grr.la",
  "pokemail.net",
  "mailinator.com",
  "mailinator2.com",
  "yopmail.com",
  "yopmail.fr",
  "yopmail.net",
  "temp-mail.org",
  "tempmail.com",
  "10minutemail.com",
  "10minutemail.net",
  "mail.tm",
  "mail.gw",
  "throwawaymail.com",
  "trashmail.com",
  "getnada.com",
  "mohmal.com",
  "maildrop.cc",
  "dispostable.com",
]);

const BLOCKED_MX_SUFFIXES = [
  "protonmail.ch",
  "tutanota.de",
  "simplelogin.co",
  "anonaddy.com",
  "addy.io",
  "mailinator.com",
  "guerrillamail.com",
  "yopmail.com",
];

const isBlockedDomainOrSubdomain = (domain: string): boolean => {
  const parts = domain.toLowerCase().split(".");
  for (let i = 0; i <= parts.length - 2; i++) {
    const candidate = parts.slice(i).join(".");
    if (BLOCKED_DOMAINS.has(candidate)) {
      return true;
    }
  }
  return false;
};

export const normalizeCanonicalEmail = (email: string): string => {
  const [rawLocal, rawDomain] = email.trim().toLowerCase().split("@");
  if (!rawLocal || !rawDomain) return email.trim().toLowerCase();

  if (rawDomain === "gmail.com" || rawDomain === "googlemail.com") {
    const withoutPlus = rawLocal.split("+")[0];
    const withoutDots = withoutPlus.replace(/\./g, "");
    return `${withoutDots}@gmail.com`;
  }

  if (
    rawDomain === "outlook.com" ||
    rawDomain === "hotmail.com" ||
    rawDomain === "live.com" ||
    rawDomain === "yahoo.com"
  ) {
    const withoutPlus = rawLocal.split("+")[0];
    return `${withoutPlus}@${rawDomain}`;
  }

  return `${rawLocal}@${rawDomain}`;
};

export const assertAllowedRegistrationEmail = async (
  email: string
): Promise<void> => {
  const domain = email.trim().toLowerCase().split("@")[1];
  if (!domain) {
    throw new BlockedEmailError("Please enter a valid email address.");
  }

  if (isBlockedDomainOrSubdomain(domain)) {
    throw new BlockedEmailError(
      "Temporary, disposable, or privacy-relay emails (such as temp-mail or Proton Mail) are not allowed. Please use a standard email provider."
    );
  }

  // Check DNS MX records (catches non-existent domains and custom domains routed to Proton/SimpleLogin/temp-mail)
  try {
    const mxRecords = await Promise.race([
      resolveMx(domain),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("MX_TIMEOUT")), 2000)
      ),
    ]);

    if (!mxRecords || mxRecords.length === 0) {
      throw new BlockedEmailError(
        "Email domain cannot receive mail. Please use a valid email address."
      );
    }

    const usesBlockedMx = mxRecords.some((mx) => {
      const host = mx.exchange.toLowerCase().replace(/\.$/, "");
      return BLOCKED_MX_SUFFIXES.some(
        (suffix) => host === suffix || host.endsWith(`.${suffix}`)
      );
    });

    if (usesBlockedMx) {
      throw new BlockedEmailError(
        "Temporary, disposable, or privacy-relay email providers are not allowed. Please use a standard email provider."
      );
    }
  } catch (err) {
    if (err instanceof BlockedEmailError) {
      throw err;
    }
    const code = (err as { code?: string }).code;
    if (code === "ENOTFOUND" || code === "ENODATA") {
      throw new BlockedEmailError(
        "Email domain does not exist or cannot receive mail."
      );
    }
    // On transient DNS timeout, fall back to domain blocklist only
  }
};
