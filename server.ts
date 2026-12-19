// Serves public/ at http://localhost:5173, Vite's default (PORT overrides).
const root = new URL("./public/", import.meta.url).pathname;
const port = Number(process.env.PORT ?? 5173);

Bun.serve({
  port,
  async fetch(req) {
    const path = new URL(req.url).pathname;
    const file = Bun.file(root + (path === "/" ? "index.html" : path.replace(/^\/+/, "").replace(/\.\.+/g, "")));
    return (await file.exists()) ? new Response(file) : new Response("Not found", { status: 404 });
  },
});

console.log(`Scoundrel is ready at http://localhost:${port}`);
