#!/usr/bin/env node
/**
 * Sync existing product `.webp` filenames in Supabase Storage bucket `Products`
 * with their product names (slugified) and update `products.image_url` +
 * `media_metadata`.
 *
 * Dry-run by default:
 *   node scripts/sync-product-webp-names.mjs
 *   node scripts/sync-product-webp-names.mjs --dry-run
 *
 * Apply Storage renames and DB updates:
 *   node scripts/sync-product-webp-names.mjs --apply
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const ENV_LOCAL_PATH = path.join(ROOT_DIR, ".env.local");

const PRODUCTS_STORAGE_BUCKET = "Products";
const PRODUCTS_STORAGE_PUBLIC_PREFIX = "/storage/v1/object/public/Products/";
const CONTROL_CHARS_OR_BACKSLASH_RE = /[\u0000-\u001F\u007F\\]/;
const CACHE_CONTROL = "31536000";
const VALID_MEDIA_CATEGORIES = new Set(["product", "promo", "brand", "general"]);
const MAX_COLLISION_ATTEMPTS = 500;

// ---------------------------------------------------------------------------
// Pure naming & path helpers (1:1 mirror of lib/product-image-naming.ts)
// ---------------------------------------------------------------------------

function slugifyProductImageName(name) {
  return String(name ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

function extractProductsBucketPath(imageUrl, supabaseUrl) {
  if (typeof imageUrl !== "string") return null;
  const trimmed = imageUrl.trim();
  if (!trimmed || CONTROL_CHARS_OR_BACKSLASH_RE.test(trimmed)) {
    return null;
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }

  if (parsed.username || parsed.password) {
    return null;
  }

  if (supabaseUrl !== undefined && String(supabaseUrl).trim() !== "") {
    let expected;
    try {
      expected = new URL(String(supabaseUrl).trim());
    } catch {
      return null;
    }

    if (expected.protocol !== "http:" && expected.protocol !== "https:") {
      return null;
    }

    if (parsed.origin !== expected.origin) {
      return null;
    }
  }

  const withoutHashOrQuery = trimmed.split("#")[0].split("?")[0];
  const schemeSeparator = withoutHashOrQuery.indexOf("://");
  if (schemeSeparator === -1) {
    return null;
  }

  const rawPathStart = withoutHashOrQuery.indexOf("/", schemeSeparator + 3);
  if (rawPathStart === -1) {
    return null;
  }

  const rawPath = withoutHashOrQuery.slice(rawPathStart);
  if (
    !rawPath.startsWith(PRODUCTS_STORAGE_PUBLIC_PREFIX) ||
    !parsed.pathname.startsWith(PRODUCTS_STORAGE_PUBLIC_PREFIX)
  ) {
    return null;
  }

  const rawRelative = rawPath.slice(PRODUCTS_STORAGE_PUBLIC_PREFIX.length);
  if (!rawRelative || rawRelative.includes("..")) {
    return null;
  }

  let decoded;
  try {
    decoded = decodeURIComponent(rawRelative);
  } catch {
    return null;
  }

  if (CONTROL_CHARS_OR_BACKSLASH_RE.test(decoded) || decoded.includes("..")) {
    return null;
  }

  const normalized = decoded.replace(/^\/+/, "");
  if (!normalized) {
    return null;
  }

  const segments = normalized.split("/");
  if (segments.some((segment) => segment === "" || segment === "." || segment === "..")) {
    return null;
  }

  return normalized;
}

function isWebpStoragePath(storagePath) {
  return String(storagePath ?? "").trim().toLowerCase().endsWith(".webp");
}

function buildTargetWebpStoragePath(currentStoragePath, productName, collisionIndex = 0) {
  const trimmedPath = String(currentStoragePath ?? "").trim().replace(/^\/+/, "");
  if (
    !trimmedPath ||
    !isWebpStoragePath(trimmedPath) ||
    trimmedPath.includes("..") ||
    CONTROL_CHARS_OR_BACKSLASH_RE.test(trimmedPath)
  ) {
    return null;
  }

  const slug = slugifyProductImageName(productName);
  if (!slug) {
    return null;
  }

  const lastSlash = trimmedPath.lastIndexOf("/");
  const folderPrefix = lastSlash >= 0 ? trimmedPath.slice(0, lastSlash + 1) : "";
  const suffix =
    Number.isInteger(collisionIndex) && collisionIndex > 0
      ? `-${collisionIndex + 1}`
      : "";

  return `${folderPrefix}${slug}${suffix}.webp`;
}

// ---------------------------------------------------------------------------
// Environment & Supabase helpers
// ---------------------------------------------------------------------------

function loadEnvLocal(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;

  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const cleaned = line.startsWith("export ") ? line.slice(7).trim() : line;
    const eqIndex = cleaned.indexOf("=");
    if (eqIndex === -1) continue;

    const key = cleaned.slice(0, eqIndex).trim();
    let value = cleaned.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (key) vars[key] = value;
  }

  return vars;
}

function getCredentials(envLocal) {
  const rawUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || envLocal.NEXT_PUBLIC_SUPABASE_URL || "";
  const supabaseUrl = rawUrl.trim().replace(/\/+$/, "");
  const serviceRoleKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    envLocal.SUPABASE_SERVICE_ROLE_KEY ||
    ""
  ).trim();

  return { supabaseUrl, serviceRoleKey };
}

function isMissingTableError(error) {
  return error?.code === "42P01" || error?.code === "PGRST205";
}

function isMissingColumnError(error) {
  return error?.code === "42703" || error?.code === "PGRST204";
}

function collectStringsFromJson(value, out) {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed) out.push(trimmed);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectStringsFromJson(item, out);
    }
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const entry of Object.values(value)) {
      collectStringsFromJson(entry, out);
    }
  }
}

function recordExternalRef(rawValue, supabaseUrl, externalUrls, externalPaths) {
  if (typeof rawValue !== "string") return;
  const trimmed = rawValue.trim();
  if (!trimmed) return;

  externalUrls.add(trimmed);
  const bucketPath = extractProductsBucketPath(trimmed, supabaseUrl);
  if (bucketPath) {
    externalPaths.add(bucketPath.toLowerCase());
  }
}

async function fetchExternalReferences(supabase, supabaseUrl) {
  const externalUrls = new Set();
  const externalPaths = new Set();

  // 1. home_banners
  {
    const { data, error } = await supabase.from("home_banners").select("image_url");
    if (error) {
      if (!isMissingTableError(error)) {
        throw new Error(`Failed to read home_banners: ${error.message}`);
      }
    } else {
      for (const row of data ?? []) {
        recordExternalRef(row?.image_url, supabaseUrl, externalUrls, externalPaths);
      }
    }
  }

  // 2. coupons
  {
    const { data, error } = await supabase.from("coupons").select("banner_image_url");
    if (error) {
      if (!isMissingTableError(error) && !isMissingColumnError(error)) {
        throw new Error(`Failed to read coupons: ${error.message}`);
      }
    } else {
      for (const row of data ?? []) {
        recordExternalRef(row?.banner_image_url, supabaseUrl, externalUrls, externalPaths);
      }
    }
  }

  // 3. combos
  {
    const { data, error } = await supabase.from("combos").select("*");
    if (error) {
      if (!isMissingTableError(error)) {
        throw new Error(`Failed to read combos: ${error.message}`);
      }
    } else {
      const strings = [];
      for (const row of data ?? []) {
        collectStringsFromJson(row, strings);
      }
      for (const s of strings) {
        if (s.includes(PRODUCTS_STORAGE_PUBLIC_PREFIX) || s.startsWith("http://") || s.startsWith("https://")) {
          recordExternalRef(s, supabaseUrl, externalUrls, externalPaths);
        }
      }
    }
  }

  // 4. store_settings
  {
    const { data, error } = await supabase.from("store_settings").select("setting_value");
    if (error) {
      if (!isMissingTableError(error)) {
        throw new Error(`Failed to read store_settings: ${error.message}`);
      }
    } else {
      const strings = [];
      for (const row of data ?? []) {
        collectStringsFromJson(row?.setting_value, strings);
      }
      for (const s of strings) {
        recordExternalRef(s, supabaseUrl, externalUrls, externalPaths);
      }
    }
  }

  return { externalUrls, externalPaths };
}

async function listFolderTakenPaths(supabase, dir, folderCache) {
  if (folderCache.has(dir)) {
    return folderCache.get(dir);
  }

  const taken = new Map();
  const limit = 1000;
  let offset = 0;

  while (true) {
    const options = offset === 0 ? { limit } : { limit, offset };
    const { data, error } = await supabase.storage
      .from(PRODUCTS_STORAGE_BUCKET)
      .list(dir, options);

    if (error) {
      throw new Error(`Failed to list storage folder "${dir || "/"}": ${error.message}`);
    }

    const items = data ?? [];
    for (const item of items) {
      if (!item?.name || item.name === ".emptyFolderPlaceholder") continue;
      const fullPath = dir ? `${dir}/${item.name}` : item.name;
      const lowerPath = fullPath.toLowerCase();
      let exactPaths = taken.get(lowerPath);
      if (!exactPaths) {
        exactPaths = new Set();
        taken.set(lowerPath, exactPaths);
      }
      exactPaths.add(fullPath);
    }

    if (items.length < limit) break;
    offset += limit;
  }

  folderCache.set(dir, taken);
  return taken;
}

async function copyStorageFileWithFallback(supabase, oldPath, newPath) {
  let copyErr = null;
  try {
    const { error } = await supabase.storage
      .from(PRODUCTS_STORAGE_BUCKET)
      .copy(oldPath, newPath);
    if (!error) return;
    copyErr = error;
  } catch (err) {
    copyErr = err;
  }

  // Fallback: download + upload with explicit contentType & cacheControl
  const { data: blob, error: downloadErr } = await supabase.storage
    .from(PRODUCTS_STORAGE_BUCKET)
    .download(oldPath);

  if (downloadErr || !blob) {
    const copyMsg = copyErr?.message || String(copyErr || "unknown copy error");
    const dlMsg = downloadErr?.message || "empty download response";
    throw new Error(`copy failed (${copyMsg}); fallback download failed (${dlMsg})`);
  }

  const buffer = Buffer.from(await blob.arrayBuffer());
  const { error: uploadErr } = await supabase.storage
    .from(PRODUCTS_STORAGE_BUCKET)
    .upload(newPath, buffer, {
      contentType: "image/webp",
      cacheControl: CACHE_CONTROL,
      upsert: false,
    });

  if (uploadErr) {
    throw new Error(`fallback upload failed: ${uploadErr.message}`);
  }
}

async function safeRemoveStorageFile(supabase, storagePath) {
  try {
    await supabase.storage.from(PRODUCTS_STORAGE_BUCKET).remove([storagePath]);
  } catch {
    // Best-effort cleanup
  }
}

async function migrateMediaMetadata(supabase, oldPath, newPath) {
  let category = "product";

  const { data: existing, error: readErr } = await supabase
    .from("media_metadata")
    .select("category")
    .eq("storage_path", oldPath)
    .maybeSingle();

  if (readErr) {
    if (isMissingTableError(readErr)) return;
    console.warn(`[WARN] Failed to read media_metadata for ${oldPath}: ${readErr.message}`);
  } else if (
    typeof existing?.category === "string" &&
    VALID_MEDIA_CATEGORIES.has(existing.category)
  ) {
    category = existing.category;
  }

  const { error: upsertErr } = await supabase.from("media_metadata").upsert(
    {
      storage_path: newPath,
      category,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "storage_path" }
  );

  if (upsertErr) {
    if (isMissingTableError(upsertErr)) return;
    console.warn(`[WARN] Failed to upsert media_metadata for ${newPath}: ${upsertErr.message}`);
    return;
  }

  const { error: deleteErr } = await supabase
    .from("media_metadata")
    .delete()
    .eq("storage_path", oldPath);

  if (deleteErr && !isMissingTableError(deleteErr)) {
    console.warn(`[WARN] Failed to delete old media_metadata for ${oldPath}: ${deleteErr.message}`);
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const args = new Set(process.argv.slice(2));
  const apply = args.has("--apply") && !args.has("--dry-run");
  const mode = apply ? "APPLY" : "DRY-RUN";

  const envLocal = loadEnvLocal(ENV_LOCAL_PATH);
  const { supabaseUrl, serviceRoleKey } = getCredentials(envLocal);

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      "Error: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required (in process.env or .env.local)."
    );
    process.exit(1);
  }

  console.log(`[sync-product-webp-names] Mode: ${mode}`);
  console.log(`Bucket: ${PRODUCTS_STORAGE_BUCKET}`);

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: products, error: productsErr } = await supabase
    .from("products")
    .select("id, name, image_url")
    .order("id", { ascending: true });

  if (productsErr) {
    throw new Error(`Failed to query products table: ${productsErr.message}`);
  }

  const rows = products ?? [];
  console.log(`Loaded ${rows.length} product(s).`);

  // Count references inside products
  const productUrlCounts = new Map();
  const productPathCounts = new Map();
  for (const row of rows) {
    const rawUrl = typeof row.image_url === "string" ? row.image_url.trim() : "";
    if (!rawUrl) continue;

    productUrlCounts.set(rawUrl, (productUrlCounts.get(rawUrl) || 0) + 1);
    const extracted = extractProductsBucketPath(rawUrl, supabaseUrl);
    if (extracted) {
      const key = extracted.toLowerCase();
      productPathCounts.set(key, (productPathCounts.get(key) || 0) + 1);
    }
  }

  // Collect references in other tables
  const { externalUrls, externalPaths } = await fetchExternalReferences(supabase, supabaseUrl);

  const folderCache = new Map();
  const planned = [];
  let skipped = 0;
  let failed = 0;

  for (const product of rows) {
    const productName = typeof product.name === "string" ? product.name.trim() : "";
    const oldUrl = typeof product.image_url === "string" ? product.image_url.trim() : "";

    if (!oldUrl) {
      skipped += 1;
      continue;
    }

    const oldPath = extractProductsBucketPath(oldUrl, supabaseUrl);
    if (!oldPath || !isWebpStoragePath(oldPath)) {
      skipped += 1;
      continue;
    }

    const oldPathLower = oldPath.toLowerCase();

    if (
      (productUrlCounts.get(oldUrl) || 0) > 1 ||
      (productPathCounts.get(oldPathLower) || 0) > 1
    ) {
      skipped += 1;
      continue;
    }

    if (externalUrls.has(oldUrl) || externalPaths.has(oldPathLower)) {
      skipped += 1;
      continue;
    }

    const baseTarget = buildTargetWebpStoragePath(oldPath, productName, 0);
    if (!baseTarget) {
      skipped += 1;
      continue;
    }

    if (oldPath === baseTarget) {
      skipped += 1;
      continue;
    }

    const lastSlash = oldPath.lastIndexOf("/");
    const dir = lastSlash >= 0 ? oldPath.slice(0, lastSlash) : "";

    let takenPaths;
    try {
      takenPaths = await listFolderTakenPaths(supabase, dir, folderCache);
    } catch (err) {
      failed += 1;
      console.error(
        `[ERROR] ${productName || product.id}: ${err instanceof Error ? err.message : String(err)}`
      );
      continue;
    }

    let newPath = null;
    let alreadyOptimal = false;
    for (let i = 0; i < MAX_COLLISION_ATTEMPTS; i += 1) {
      const candidate = buildTargetWebpStoragePath(oldPath, productName, i);
      if (!candidate) break;
      const candidateLower = candidate.toLowerCase();

      if (candidate === oldPath) {
        alreadyOptimal = true;
        break;
      }

      const existingAtLower = takenPaths.get(candidateLower);
      const collidesWithOther =
        existingAtLower !== undefined &&
        [...existingAtLower].some((existingPath) => existingPath !== oldPath);

      if (!collidesWithOther) {
        newPath = candidate;
        if (existingAtLower) {
          existingAtLower.add(candidate);
        } else {
          takenPaths.set(candidateLower, new Set([candidate]));
        }
        break;
      }
    }

    if (alreadyOptimal) {
      skipped += 1;
      continue;
    }

    if (!newPath) {
      failed += 1;
      console.error(
        `[ERROR] ${productName || product.id}: could not find free filename for ${oldPath}`
      );
      continue;
    }

    const { data: publicUrlData } = supabase.storage
      .from(PRODUCTS_STORAGE_BUCKET)
      .getPublicUrl(newPath);
    const newUrl = publicUrlData.publicUrl;

    planned.push({
      id: product.id,
      productName: productName || String(product.id),
      oldUrl: product.image_url,
      oldPath,
      newPath,
      newUrl,
    });
  }

  if (!apply) {
    if (planned.length === 0) {
      console.log("\nNo renames planned.");
    } else {
      console.log("\nPlanned renames:");
      for (const item of planned) {
        console.log(`${item.productName} | ${item.oldPath} -> ${item.newPath}`);
      }
    }

    console.log("\nSummary:");
    console.log(`  planned: ${planned.length}`);
    console.log(`  skipped: ${skipped}`);
    console.log(`  failed:  ${failed}`);

    if (failed > 0) {
      process.exit(1);
    }
    return;
  }

  let renamed = 0;

  for (const item of planned) {
    try {
      // 1. Copy oldPath -> newPath (with download + upload fallback)
      await copyStorageFileWithFallback(supabase, item.oldPath, item.newPath);

      // 2. Verify newUrl returns HTTP 200 before mutating DB
      let headStatus = 0;
      try {
        const headRes = await fetch(item.newUrl, {
          method: "HEAD",
          cache: "no-store",
        });
        headStatus = headRes.status;
      } catch (fetchErr) {
        await safeRemoveStorageFile(supabase, item.newPath);
        throw new Error(
          `HEAD verification threw for ${item.newPath}: ${
            fetchErr instanceof Error ? fetchErr.message : String(fetchErr)
          }`
        );
      }

      if (headStatus !== 200) {
        await safeRemoveStorageFile(supabase, item.newPath);
        throw new Error(
          `HEAD verification returned HTTP ${headStatus} for ${item.newPath}; aborted before DB update`
        );
      }

      // 3. Update products.image_url where id = product.id AND image_url = oldUrl
      const { data: updatedRows, error: updateErr } = await supabase
        .from("products")
        .update({ image_url: item.newUrl, updated_at: new Date().toISOString() })
        .eq("id", item.id)
        .eq("image_url", item.oldUrl)
        .select("id");

      if (updateErr || !updatedRows || updatedRows.length === 0) {
        await safeRemoveStorageFile(supabase, item.newPath);
        const reason = updateErr
          ? updateErr.message
          : "no matching row updated (image_url may have changed concurrently)";
        throw new Error(`DB update failed for product ${item.id}: ${reason}`);
      }

      // 4. Migrate media_metadata (preserve category, default "product")
      await migrateMediaMetadata(supabase, item.oldPath, item.newPath);

      // 5. Remove oldPath from Storage
      const { error: removeErr } = await supabase.storage
        .from(PRODUCTS_STORAGE_BUCKET)
        .remove([item.oldPath]);

      if (removeErr) {
        throw new Error(
          `DB updated to ${item.newPath}, but failed to remove old file ${item.oldPath}: ${removeErr.message}`
        );
      }

      renamed += 1;
      console.log(`[RENAMED] ${item.productName} | ${item.oldPath} -> ${item.newPath}`);
    } catch (err) {
      failed += 1;
      console.error(
        `[ERROR] ${item.productName} | ${item.oldPath} -> ${item.newPath}: ${
          err instanceof Error ? err.message : String(err)
        }`
      );
    }
  }

  console.log("\nSummary:");
  console.log(`  renamed: ${renamed}`);
  console.log(`  skipped: ${skipped}`);
  console.log(`  failed:  ${failed}`);

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
