export default function middleware(request) {
  const host = (request.headers.get("host") || "").split(":")[0].toLowerCase();
  const url = new URL(request.url);
  if (host.endsWith(".vercel.app") && url.pathname !== "/__pass") {
    url.protocol = "https:";
    url.hostname = "uhuruppm.com";
    url.port = "";
    return Response.redirect(url, 307);
  }
  return new Response(null, { headers: { "x-middleware-next": "1" } });
}
