const GRAVATAR_AVATAR_URL = "https://www.gravatar.com/avatar";
const AVATAR_PIXELS = 48;

export async function buildGravatarUrl(email: string): Promise<string> {
  const emailBytes = new TextEncoder().encode(email.trim().toLowerCase());
  const digest = await crypto.subtle.digest("SHA-256", emailBytes);
  const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${GRAVATAR_AVATAR_URL}/${hash}?s=${AVATAR_PIXELS}&d=404`;
}
