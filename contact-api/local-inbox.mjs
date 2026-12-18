import { createServer } from "node:http";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const inbox = process.env.CONTACT_INBOX || fileURLToPath(new URL("./inbox/", import.meta.url));

createServer(async (req, res) => {
  function reject(code) {
    res.writeHead(code, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Your enquiry could not be saved. Go back, check your details and try again.");
  }

  if (req.url !== "/service/send/message" || req.method !== "POST") return reject(404);
  if (!req.headers["content-type"]?.startsWith("application/json")) return reject(415);
  if (req.headers["sec-fetch-site"] === "cross-site") return reject(403);

  try {
    let body = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 65536) return reject(413);
    }
    let payload;
    try {
      payload = JSON.parse(body);
    } catch {
      return reject(400);
    }
    const fields = payload?.fields;
    const value = key => typeof fields?.[key] === "string" ? fields[key].trim() : "";
    const name = value("name");
    const email = value("email");
    const message = value("message");
    const category = payload?.category;
    if (typeof category !== "string" || category.length > 64) return reject(422);
    if (!name || name.length > 100 || !message || Buffer.byteLength(message) > 2000 ||
        !email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reject(422);

    await mkdir(inbox, { recursive: true, mode: 0o700 });
    const enquiry = { received: new Date().toISOString(), category, name, email, message };
    await writeFile(join(inbox, randomUUID() + ".json"), JSON.stringify(enquiry, null, 2), { flag: "wx", mode: 0o600 });
    res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ status: "ok" }));
  } catch (error) {
    console.error("Enquiry write failed", error.code);
    reject(500);
  }
}).listen(Number(process.env.CONTACT_PORT || 8001), "127.0.0.1");
