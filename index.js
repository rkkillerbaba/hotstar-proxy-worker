export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    
    // 1. Browser ke preflight (OPTIONS) request ko handle karein taaki CORS error na aaye
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
          "Access-Control-Allow-Headers": "*",
          "Access-Control-Max-Age": "86400",
        },
      });
    }

    // 2. Final streaming URL jo hume fetch karna hai (Query parameter se aayega)
    const targetUrl = url.searchParams.get("url");
    if (!targetUrl) {
      return new Response("Missing 'url' query parameter.", { status: 400 });
    }

    try {
      // 3. Hotstar ke original request headers ko manually create karein
      const modifiedHeaders = new Headers();
      modifiedHeaders.set("User-Agent", "Hotstar;in.startv.hotstar/26.04.27.10.12572 (Android/13)");
      modifiedHeaders.set("X-HS-Platform", "android");
      modifiedHeaders.set("X-HS-App-ID", "accba62b-3681-4592-8e8b-f52ccd7c2126");
      modifiedHeaders.set("X-Country-Code", "in");
      modifiedHeaders.set("Accept-Encoding", "gzip");
      modifiedHeaders.set("Connection", "keep-alive");

      // 4. Cloudflare backend se original Hotstar stream ko fetch karein
      const response = await fetch(targetUrl, {
        method: request.method,
        headers: modifiedHeaders,
      });

      // 5. Response headers mein CORS headers inject karein taaki Blogger player ise accept kare
      const responseHeaders = new Headers(response.headers);
      responseHeaders.set("Access-Control-Allow-Origin", "*");
      responseHeaders.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
      responseHeaders.set("Access-Control-Allow-Headers", "*");

      // 6. Modified response browser ko bhein
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
      });

    } catch (error) {
      return new Response("Error fetching the stream: " + error.message, { status: 500 });
    }
  },
};
