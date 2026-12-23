/** Webhook endpoints must use HTTPS before they can receive tip events. */
export function isValidHttpsUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    return new URL(trimmed).protocol === "https:";
  } catch {
    return false;
  }
}

/** Whether a dotted IPv4 address is loopback, private, link-local or unspecified. */
function isBlockedIpv4(a: number, b: number): boolean {
  return (
    a === 0 || // 0.0.0.0/8 (unspecified)
    a === 10 || // 10.0.0.0/8
    a === 127 || // 127.0.0.0/8 loopback
    (a === 169 && b === 254) || // 169.254.0.0/16 link-local, incl. cloud metadata
    (a === 172 && b >= 16 && b <= 31) || // 172.16.0.0/12
    (a === 192 && b === 168) // 192.168.0.0/16
  );
}

function parseIpv4(host: string): [number, number] | null {
  const match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!match) return null;
  const octets = match.slice(1).map(Number);
  if (octets.some((n) => n > 255)) return null;
  return [octets[0], octets[1]];
}

/**
 * The IPv4 address embedded in an IPv4-mapped IPv6 host, if any. The URL parser
 * rewrites `::ffff:127.0.0.1` as `::ffff:7f00:1`, so both forms are handled.
 */
function mappedIpv4(host: string): [number, number] | null {
  if (!host.startsWith("::ffff:")) return null;
  const rest = host.slice("::ffff:".length);
  const dotted = parseIpv4(rest);
  if (dotted) return dotted;
  const hex = rest.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (!hex) return null;
  const high = parseInt(hex[1], 16);
  return [high >> 8, high & 0xff];
}

function isBlockedIpv6(host: string): boolean {
  if (/^[0:]+$/.test(host)) return true; // :: (unspecified)
  if (/^[0:]+1$/.test(host)) return true; // ::1 loopback, in any spelling
  const mapped = mappedIpv4(host);
  if (mapped) return isBlockedIpv4(...mapped);
  // fc00::/7 unique local and fe80::/10 link-local
  return /^f[cd][0-9a-f]{0,2}:/.test(host) || /^fe[89ab][0-9a-f]?:/.test(host);
}

function isBlockedHostname(rawHostname: string): boolean {
  // Strip IPv6 brackets and a trailing FQDN dot, then lowercase.
  const host = rawHostname
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, "")
    .replace(/\.+$/, "");
  if (!host) return true;

  // localhost, RFC 6761 *.localhost and mDNS *.local names
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) {
    return true;
  }

  if (host.includes(":")) return isBlockedIpv6(host);

  const ipv4 = parseIpv4(host);
  return ipv4 ? isBlockedIpv4(...ipv4) : false;
}

/**
 * Whether a webhook URL points at a public host. Rejects non-HTTP(S) URLs,
 * localhost names, and loopback, private, link-local and unspecified IPv4 and
 * IPv6 addresses, including IPv4-mapped IPv6 forms.
 */
export function isPublicWebhookUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return false;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return false;

  return !isBlockedHostname(url.hostname);
}
