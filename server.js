const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path");
for (const env of [
  ".env.local",
  path.join(process.env.LOCALAPPDATA || ".", "BriefReady", ".env.local"),
])
  if (fs.existsSync(env)) process.loadEnvFile(env);
const handler = require("./api/analyse");
http
  .createServer((req, res) => {
    if (!["localhost:4173", "127.0.0.1:4173"].includes(req.headers.host)) {
      res.writeHead(403);
      return res.end();
    }
    if (req.url === "/api/analyse") return handler(req, res);
    const file = req.url === "/" ? "index.html" : req.url.slice(1);
    if (!/^(fonts\/)?[\w.-]+\.(html|css|js|woff2|svg)$/.test(file)) {
      res.writeHead(404);
      return res.end();
    }
    fs.readFile(path.join(__dirname, "public", file), (err, data) => {
      if (err) {
        res.writeHead(404);
        return res.end();
      }
      res.setHeader(
        "Content-Type",
        {
          html: "text/html; charset=utf-8",
          css: "text/css",
          js: "application/javascript",
          woff2: "font/woff2",
          svg: "image/svg+xml",
        }[file.split(".").pop()],
      );
      res.end(data);
    });
  })
  .listen(4173, "127.0.0.1", () =>
    console.log("BriefReady http://127.0.0.1:4173"),
  );
