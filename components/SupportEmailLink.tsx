import Link from "next/link";
import { getSupportEmail } from "@/lib/env";

/**
 * Renders the support mailto link, or a link to the About page when no
 * SUPPORT_EMAIL is configured (instead of a fake placeholder address).
 */
export default function SupportEmailLink() {
  const supportEmail = getSupportEmail();
  if (supportEmail) return <a href={`mailto:${supportEmail}`}>{supportEmail}</a>;
  return <Link href="/about">our team (see the About page)</Link>;
}
