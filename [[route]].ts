import { normalize, artistSortKey, albumSortTitle } from "../../src/sort";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const query = url.searchParams.get("q")?.trim() ?? "";

  const rows = await env.DB.prepare(`
    SELECT
      a.id AS album_id,
      a.title AS album_title,
      ar.id AS artist_id,
      ar.display_name AS artist_name,
      ar.sort_key AS artist_sort_key,
      ar.artist_type
    FROM albums a
    JOIN artists ar ON ar.id = a.artist_id
    ORDER BY ar.sort_key COLLATE NOCASE, a.sort_title COLLATE NOCASE
  `).all<CatalogueRow>();

  const all = rows.results ?? [];
  const q = normalize(query);
  const filtered = q
    ? all.filter(row =>
        normalize(row.artist_name).includes(q) ||
        normalize(row.album_title).includes(q)
      )
    : all;

  const numbered = filtered.map((row, index) => ({
    entryNumber: index + 1,
    albumId: row.album_id,
    albumTitle: row.album_title,
    artistId: row.artist_id,
    artistName: row.artist_name,
    artistSortKey: row.artist_sort_key,
    artistType: row.artist_type
  }));

  return Response.json({ catalogue: numbered });
};

interface AddBody {
  artist?: unknown;
  artistType?: unknown;
  artistSortKey?: unknown;
  album?: unknown;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let body: AddBody;
  try {
    body = await request.json<AddBody>();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const artist = cleanText(body.artist);
  const album = cleanText(body.album);
  const artistType = body.artistType === "group" ? "group" : "person";
  const manualKey = cleanText(body.artistSortKey);

  if (!artist || !album) {
    return jsonError("Artist and album title are required.", 400);
  }

  const sortKey = manualKey || artistSortKey(artist, artistType);
  const sortTitle = albumSortTitle(album);

  const existing = await env.DB.prepare(
    "SELECT id FROM albums WHERE artist_id = ? AND sort_title = ? COLLATE NOCASE"
  ).bind(await getOrCreateArtist(env, artist, sortKey, artistType), sortTitle).first();

  if (existing) {
    return jsonError("This artist–album combination is already catalogued.", 409);
  }

  const result = await env.DB.prepare(
    "INSERT INTO albums (artist_id, title, sort_title) VALUES (?, ?, ?)"
  ).bind(await getOrCreateArtist(env, artist, sortKey, artistType), album, sortTitle).run();

  return Response.json({ id: result.meta.last_row_id, message: "Album added." }, { status: 201 });
};

export const onRequestDelete: PagesFunction<Env> = async ({ params, env }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return jsonError("Invalid album ID.", 400);
  }

  const album = await env.DB.prepare("SELECT id, artist_id FROM albums WHERE id = ?").bind(id).first();
  if (!album) return jsonError("Album not found.", 404);

  await env.DB.batch([
    env.DB.prepare("DELETE FROM albums WHERE id = ?").bind(id),
    env.DB.prepare(
      "DELETE FROM artists WHERE id = ? AND NOT EXISTS (SELECT 1 FROM albums WHERE artist_id = ?)"
    ).bind(album.artist_id, album.artist_id)
  ]);

  return Response.json({ message: "Album removed." });
};

async function getOrCreateArtist(
  env: Env,
  displayName: string,
  sortKey: string,
  artistType: "person" | "group"
): Promise<number> {
  const found = await env.DB.prepare(
    "SELECT id FROM artists WHERE sort_key = ? COLLATE NOCASE"
  ).bind(sortKey).first<{ id: number }>();

  if (found) return found.id;

  const inserted = await env.DB.prepare(
    "INSERT INTO artists (display_name, sort_key, artist_type) VALUES (?, ?, ?)"
  ).bind(displayName, sortKey, artistType).run();

  return Number(inserted.meta.last_row_id);
}

function cleanText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

interface Env {
  DB: D1Database;
}

interface CatalogueRow {
  album_id: number;
  album_title: string;
  artist_id: number;
  artist_name: string;
  artist_sort_key: string;
  artist_type: "person" | "group";
}
