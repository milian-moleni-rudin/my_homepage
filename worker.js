export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    if (response.status === 404 || response.status === 405) return response;

    const pathname = new URL(request.url).pathname.toLowerCase();
    const lastSegment = pathname.split("/").filter(Boolean).pop() || "";
    const extension = lastSegment.includes(".")
      ? lastSegment.split(".").pop()
      : "html";

    const mimeTypes = {
      html: "text/html; charset=utf-8",
      css: "text/css; charset=utf-8",
      js: "text/javascript; charset=utf-8",
      mjs: "text/javascript; charset=utf-8",
      json: "application/json; charset=utf-8",
      glb: "model/gltf-binary",
      svg: "image/svg+xml",
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      webp: "image/webp",
      ico: "image/x-icon",
      woff: "font/woff",
      woff2: "font/woff2"
    };

    const headers = new Headers(response.headers);
    const mimeType = mimeTypes[extension];
    if (mimeType) headers.set("Content-Type", mimeType);
    headers.delete("Content-Disposition");
    headers.set("X-Content-Type-Options", "nosniff");

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }
};
