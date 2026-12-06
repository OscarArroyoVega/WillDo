const fs = require("node:fs/promises");
const path = require("node:path");
const { Client } = require("pg");
const { invalid, HttpError } = require("./http");

const MAX_BYTES = 240000;
const MAX_ENTRIES = 100;
const supported = /\.(txt|md|csv)$/i;
const limit = () =>
  invalid("Choose a smaller scope. A snapshot holds up to 100 entries and 240 KB.");
const identifier = (value) => '"' + String(value).replaceAll('"', '""') + '"';

async function catalog(userId) {
  if (!process.env.WILLDO_CONNECTORS_FILE) return [];
  const entries = JSON.parse(await fs.readFile(process.env.WILLDO_CONNECTORS_FILE, "utf8"));
  return entries.filter((entry) => entry.users?.includes(userId));
}

function pack(entries) {
  if (!Array.isArray(entries) || entries.length > MAX_ENTRIES) throw limit();
  let content = "";
  let bytes = 0;
  const sections = [];
  for (const { locator, text } of entries) {
    if (
      typeof text !== "string" ||
      typeof locator !== "string" ||
      !locator.trim() ||
      locator.length > 1024
    )
      throw invalid("Each entry needs text and a valid locator.");
    if (!text.trim()) continue;
    if (text.includes("\0")) throw invalid("Use UTF-8 text files.");
    bytes += Buffer.byteLength(text) + 2;
    if (bytes > MAX_BYTES) throw limit();
    if (content) content += "\n\n";
    const start = content.length;
    content += text;
    sections.push({ locator, start, end: content.length });
  }
  if (!sections.length) throw invalid("No readable material was found in that scope.");
  return { content, sections, char_count: content.length };
}

async function folder(root) {
  const entries = [];
  let bytes = 0;
  let visited = 0;
  async function walk(relative) {
    const dir = await fs.opendir(path.join(root, relative));
    for await (const item of dir) {
      if (++visited > 3000) throw limit();
      if (item.name.startsWith(".") || item.isSymbolicLink()) continue;
      const name = path.join(relative, item.name);
      if (item.isDirectory()) await walk(name);
      if (!item.isFile() || !supported.test(name)) continue;
      const file = path.join(root, name);
      bytes += (await fs.stat(file)).size;
      if (bytes > MAX_BYTES || entries.length >= MAX_ENTRIES) throw limit();
      entries.push({ locator: name, text: await fs.readFile(file, "utf8") });
    }
  }
  await walk("");
  return entries.sort((a, b) => a.locator.localeCompare(b.locator));
}

async function bucket(entry) {
  const { S3Client, ListObjectsV2Command, GetObjectCommand } = require("@aws-sdk/client-s3");
  const client = new S3Client({ region: entry.region });
  const entries = [];
  let bytes = 0;
  let token;
  try {
    do {
      const page = await client.send(
        new ListObjectsV2Command({
          Bucket: entry.bucket,
          Prefix: entry.prefix,
          ContinuationToken: token,
        }),
      );
      for (const item of page.Contents || []) {
        if (!supported.test(item.Key)) continue;
        bytes += item.Size;
        if (entries.length >= MAX_ENTRIES || bytes > MAX_BYTES) throw limit();
        const object = await client.send(
          new GetObjectCommand({
            Bucket: entry.bucket,
            Key: item.Key,
            IfMatch: item.ETag,
          }),
        );
        entries.push({ locator: item.Key, text: await object.Body.transformToString() });
      }
      token = page.NextContinuationToken;
    } while (token);
  } finally {
    client.destroy();
  }
  return entries;
}

async function rows(entry) {
  const columns = [...new Set([entry.key, ...entry.columns])].map(identifier).join(", ");
  const table = [entry.schema, entry.table].filter(Boolean).map(identifier).join(".");
  const query = `SELECT ${columns} FROM ${table} ORDER BY ${identifier(entry.key)} LIMIT ${MAX_ENTRIES + 1}`;
  let result;
  if (entry.kind === "sqlite") {
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(entry.path, { readOnly: true });
    try {
      result = db.prepare(query).all();
    } finally {
      db.close();
    }
  } else {
    const dsn = process.env[entry.dsnEnv];
    if (!dsn) throw Error("Missing database configuration");
    const db = new Client({
      connectionString: dsn,
      connectionTimeoutMillis: 5000,
      statement_timeout: 10000,
    });
    try {
      await db.connect();
      await db.query("BEGIN READ ONLY");
      result = (await db.query(query)).rows;
    } finally {
      await db.end();
    }
  }
  return result.map((row) => ({
    locator: `${entry.table} · ${entry.key}=${row[entry.key]}`,
    text: JSON.stringify(row),
  }));
}

async function importConnector(entry) {
  try {
    let entries;
    switch (entry.kind) {
      case "folder":
        entries = await folder(entry.path);
        break;
      case "s3":
        entries = await bucket(entry);
        break;
      case "sqlite":
      case "postgres":
        entries = await rows(entry);
        break;
      default:
        throw invalid("Unsupported connection type.");
    }
    return pack(entries);
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(
      502,
      "source_unavailable",
      "Could not read the approved scope. Check the connection and try again.",
    );
  }
}
module.exports = { catalog, pack, importConnector, supported };
