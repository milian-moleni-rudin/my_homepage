import { HTML } from "./site.js";

export default {
  async fetch() {
    return new Response(HTML, {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        "referrer-policy": "strict-origin-when-cross-origin",
        "permissions-policy": "camera=(), microphone=(), geolocation=()",
        "content-security-policy": "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: https://upload.wikimedia.org; connect-src 'self' https://api.wikimedia.org https://wikimedia.org https://raw.githubusercontent.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
      }
    });
  }
};