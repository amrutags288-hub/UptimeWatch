const dns = require('dns').promises;
const net = require('net');
const ApiError = require('./ApiError');

// True for loopback, private, link-local, CGNAT and other non-public addresses.
function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return (
      a === 0 || a === 10 || a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    );
  }
  if (net.isIPv6(ip)) {
    const l = ip.toLowerCase();
    if (l === '::1' || l === '::') return true;
    if (l.startsWith('fc') || l.startsWith('fd') || l.startsWith('fe80')) return true;
    if (l.startsWith('::ffff:')) {
      const rest = l.slice(7);
      return rest.includes('.') ? isPrivateIp(rest) : true; // hex form: be conservative
    }
    return false;
  }
  return true; // not an IP at all: treat as unsafe
}

// SSRF guard: only http(s) URLs that resolve to public addresses are allowed.
async function assertPublicUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new ApiError(400, 'Invalid URL');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new ApiError(400, 'Only http and https URLs are allowed');
  }
  if (process.env.ALLOW_PRIVATE_URLS === 'true') return parsed;

  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  let addresses;
  if (net.isIP(host)) {
    addresses = [{ address: host }];
  } else {
    try {
      addresses = await dns.lookup(host, { all: true });
    } catch {
      throw new ApiError(400, 'Hostname could not be resolved');
    }
  }
  if (addresses.some((a) => isPrivateIp(a.address))) {
    throw new ApiError(400, 'URLs that point to private or internal addresses are not allowed');
  }
  return parsed;
}

module.exports = { assertPublicUrl, isPrivateIp };
