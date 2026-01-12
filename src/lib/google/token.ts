import "server-only";
import { jwtVerify, createRemoteJWKSet } from "jose";

const GOOGLE_JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs")
);

const ALLOWED_DOMAINS = ["najah.edu", "najah.edu.jo"];
async function verifyGoogleToken(idToken: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID;

  if (!clientId) {
    throw new Error("GOOGLE_CLIENT_ID environment variable not set");
  }

  const { payload } = await jwtVerify(idToken, GOOGLE_JWKS, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: clientId,
  });

  return payload;
}

export async function verifyGoogleIdTokenAndNajah(idToken: string) {
  const payload = await verifyGoogleToken(idToken);
  const email = payload?.email ?? "";
  const sub = payload?.sub ?? ""; // From what I read, the email could change, so this is the correct thing to store and use in DB

  if (!email || !sub) {
    throw new Error("Email or sub not found in token");
  }

  //@ts-expect-error - email is a string, if it was otherwise we would have got rid of it above
  const domain = email?.split("@")[1] ?? "";
  if (!ALLOWED_DOMAINS.includes(domain)) {
    throw new Error("Invalid domain");
  }
  return payload;
}
