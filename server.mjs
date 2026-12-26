import http from "node:http";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.join(__dirname, "data");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const LIKES_FILE = path.join(DATA_DIR, "likes.json");
const WISHES_FILE = path.join(DATA_DIR, "wishes.json");

const PHOTO_IDS = ["gallery_1", "gallery_2", "gallery_3", "gallery_4"];

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".pdf": "application/pdf",
  ".ico": "image/x-icon",
};

await fsp.mkdir(UPLOADS_DIR, { recursive: true });

async function readJson(file, fallback) {
  try {
    const raw = await fsp.readFile(file, "utf8");
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function writeJson(file, value) {
  const tmp = `${file}.${process.pid}.tmp`;
  await fsp.writeFile(tmp, JSON.stringify(value, null, 2), "utf8");
  await fsp.rename(tmp, file);
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

async function readBody(req, maxBytes = 28 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw Object.assign(new Error("Payload too large"), { status: 413 });
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function buildLikesPayload(store, voterId) {
  const counts = {};
  const liked = {};
  for (const id of PHOTO_IDS) {
    const voters = Array.isArray(store[id]) ? store[id] : [];
    counts[id] = voters.length;
    liked[id] = voterId ? voters.includes(voterId) : false;
  }
  return { counts, liked };
}

async function saveDataUrl(dataUrl, kind) {
  const match = /^data:([a-z0-9/+.-]+);base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl || "");
  if (!match) return null;
  const mime = match[1].toLowerCase();
  const extMap = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "video/mp4": ".mp4",
    "video/webm": ".webm",
    "video/quicktime": ".mov",
  };
  const ext = extMap[mime] || (kind === "video" ? ".webm" : ".jpg");
  const filename = `${kind}-${crypto.randomUUID()}${ext}`;
  const outPath = path.join(UPLOADS_DIR, filename);
  await fsp.writeFile(outPath, Buffer.from(match[2], "base64"));
  return `/data/uploads/${filename}`;
}

async function serveStatic(req, res, pathname) {
  const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  let decoded;
  try {
    decoded = decodeURIComponent(rel);
  } catch {
    res.writeHead(400);
    res.end("Bad Request");
    return;
  }
  const abs = path.resolve(__dirname, decoded);
  if (abs !== __dirname && !abs.startsWith(__dirname + path.sep)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  let stat;
  try {
    stat = await fsp.stat(abs);
    if (!stat.isFile()) throw new Error("Not a file");
  } catch {
    res.writeHead(404);
    res.end("Not Found");
    return;
  }

  const ext = path.extname(abs).toLowerCase();
  const mime = MIME_TYPES[ext] || "application/octet-stream";
  const range = req.headers.range;

  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match) {
      res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
      res.end();
      return;
    }
    const start = match[1] ? Number(match[1]) : 0;
    const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
    if (start > end || start >= stat.size) {
      res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
      res.end();
      return;
    }
    res.writeHead(206, {
      "Content-Type": mime,
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
      "Accept-Ranges": "bytes",
      "Content-Length": end - start + 1,
    });
    fs.createReadStream(abs, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    "Content-Type": mime,
    "Accept-Ranges": "bytes",
    "Content-Length": stat.size,
  });
  fs.createReadStream(abs).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const pathname = url.pathname;

    if (pathname === "/api/likes" && req.method === "GET") {
      const voterId = (url.searchParams.get("voterId") || "").trim();
      const store = await readJson(LIKES_FILE, {});
      return sendJson(res, 200, buildLikesPayload(store, voterId));
    }

    if (pathname === "/api/likes/toggle" && req.method === "POST") {
      const body = JSON.parse((await readBody(req)) || "{}");
      const { photoId, voterId, desiredLiked } = body;
      if (!PHOTO_IDS.includes(photoId) || !voterId) {
        return sendJson(res, 400, { error: "Invalid photoId or voterId" });
      }
      const store = await readJson(LIKES_FILE, {});
      const list = new Set(Array.isArray(store[photoId]) ? store[photoId] : []);
      if (desiredLiked) list.add(voterId);
      else list.delete(voterId);
      store[photoId] = Array.from(list);
      await writeJson(LIKES_FILE, store);
      return sendJson(res, 200, buildLikesPayload(store, voterId));
    }

    if (pathname === "/api/wishes" && req.method === "GET") {
      const wishes = await readJson(WISHES_FILE, []);
      return sendJson(res, 200, { wishes, count: wishes.length });
    }

    if (pathname === "/api/wishes/upload-url") {
      return sendJson(res, 404, { error: "Direct upload not configured locally" });
    }

    if (pathname === "/api/wishes" && req.method === "POST") {
      const body = JSON.parse((await readBody(req)) || "{}");
      const name = String(body.name || "").trim().slice(0, 80);
      const message = String(body.message || "").trim().slice(0, 1000);
      const photoUrl = body.photoDataUrl ? await saveDataUrl(body.photoDataUrl, "photo") : null;
      const videoUrl = body.videoDataUrl ? await saveDataUrl(body.videoDataUrl, "video") : null;

      if (!name) return sendJson(res, 400, { error: "Please enter your name." });
      if (!message && !photoUrl && !videoUrl) {
        return sendJson(res, 400, { error: "Please write a wish or attach a photo/video." });
      }

      const wishes = await readJson(WISHES_FILE, []);
      wishes.unshift({
        id: crypto.randomUUID(),
        name,
        message,
        photoUrl,
        videoUrl,
        createdAt: new Date().toISOString(),
      });
      await writeJson(WISHES_FILE, wishes);
      return sendJson(res, 201, { wishes, count: wishes.length });
    }

    if (req.method === "GET" || req.method === "HEAD") {
      return await serveStatic(req, res, pathname);
    }

    res.writeHead(405);
    res.end("Method Not Allowed");
  } catch (err) {
    const status = err?.status || 500;
    sendJson(res, status, { error: err?.message || "Server error" });
  }
});

server.listen(PORT, () => {
  console.log(`Aiman & Hiba wedding invitation running at http://localhost:${PORT}`);
});
