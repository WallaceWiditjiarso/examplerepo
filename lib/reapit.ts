const REAPIT_TOKEN_URL = "https://connect.reapit.cloud/token";
const REAPIT_PLATFORM_URL = "https://platform.reapit.cloud";
const DEFAULT_API_VERSION = "2020-01-31";
const DEFAULT_ENTITY_TYPE = "websiteEnquiry";

export type ContactFormPayload = {
  name: string;
  email: string;
  phone: string;
  propertyInterest: string;
  investorType: string;
  message?: string;
};

export type ReapitMetadataResponse = {
  success: true;
  location: string | null;
  entityType: string;
  entityId: string;
  submittedAt: string;
};

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function getReapitConfig() {
  return {
    clientId: process.env.REAPIT_CLIENT_ID,
    clientSecret: process.env.REAPIT_CLIENT_SECRET,
    customerId: process.env.REAPIT_CUSTOMER_ID,
    apiVersion: process.env.REAPIT_API_VERSION || DEFAULT_API_VERSION,
    entityType: process.env.REAPIT_ENQUIRY_ENTITY_TYPE || DEFAULT_ENTITY_TYPE,
  };
}

export function validateContactPayload(payload: Partial<ContactFormPayload>) {
  const errors: string[] = [];

  if (!payload.name?.trim()) errors.push("Name is required.");
  if (!payload.email?.trim()) errors.push("Email is required.");
  if (!payload.phone?.trim()) errors.push("Phone is required.");
  if (!payload.propertyInterest?.trim()) errors.push("Property interest is required.");
  if (!payload.investorType?.trim()) errors.push("Investor type is required.");

  if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    errors.push("Email address is invalid.");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

async function getAccessToken() {
  const clientId = requiredEnv("REAPIT_CLIENT_ID");
  const clientSecret = requiredEnv("REAPIT_CLIENT_SECRET");

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
  });

  const response = await fetch(REAPIT_TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to get Reapit token (${response.status}): ${errorText}`);
  }

  const json = (await response.json()) as { access_token?: string };

  if (!json.access_token) {
    throw new Error("Reapit token response did not contain an access_token.");
  }

  return json.access_token;
}

function buildMetadataPayload(payload: ContactFormPayload) {
  const entityType = process.env.REAPIT_ENQUIRY_ENTITY_TYPE || DEFAULT_ENTITY_TYPE;
  const submittedAt = new Date().toISOString();
  const entityId = crypto.randomUUID();

  return {
    entityType,
    entityId,
    metadata: {
      source: "ppm-website-contact-form",
      submittedAt,
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone.trim(),
      propertyInterest: payload.propertyInterest.trim(),
      investorType: payload.investorType.trim(),
      message: payload.message?.trim() || "",
    },
  };
}

export async function submitEnquiryToReapit(
  payload: ContactFormPayload,
): Promise<ReapitMetadataResponse> {
  const customerId = requiredEnv("REAPIT_CUSTOMER_ID");
  const apiVersion = process.env.REAPIT_API_VERSION || DEFAULT_API_VERSION;
  const accessToken = await getAccessToken();
  const requestBody = buildMetadataPayload(payload);

  const response = await fetch(`${REAPIT_PLATFORM_URL}/metadata`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "api-version": apiVersion,
      "reapit-customer": customerId,
    },
    body: JSON.stringify(requestBody),
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Reapit metadata request failed (${response.status}): ${errorText}`);
  }

  return {
    success: true,
    location: response.headers.get("location"),
    entityType: requestBody.entityType,
    entityId: requestBody.entityId,
    submittedAt: requestBody.metadata.submittedAt,
  };
}

export async function testReapitConnection() {
  const accessToken = await getAccessToken();
  return { success: true, hasAccessToken: Boolean(accessToken) };
}
