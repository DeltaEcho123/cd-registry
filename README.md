# CD Registry

A simple browser-based catalogue for a personal CD collection, built with Cloudflare Pages, Pages Functions, TypeScript, and Cloudflare D1.

## Features

- Alphabetical catalogue: artist, then album title
- Artist sorting by surname for people and first significant word for groups
- Manual artist sorting-key override
- Literal album-title sorting, including leading articles
- Dynamic entry numbers
- Search by artist or album
- Add and remove albums
- Automatic removal of artists with no remaining albums
- One entry per artist–album combination

## Setup

1. Install dependencies:

```bash
npm install
```

2. Install and log in to Wrangler:

```bash
npm install -g wrangler
wrangler login
```

3. Create the D1 database:

```bash
wrangler d1 create cd-registry
```

Copy the displayed `database_id` into `wrangler.toml`.

4. Create the database tables:

```bash
npm run db:remote
```

5. Run locally:

```bash
npm run dev
```

6. Deploy:

```bash
npm run deploy
```

## Data model

Artists have:

- `display_name`: the name shown in the interface
- `sort_key`: the value used for alphabetical ordering
- `artist_type`: `person` or `group`

Albums have:

- `title`: the title displayed exactly as entered
- `sort_title`: the normalized value used for ordering
- `artist_id`: link to the artist

Entry numbers are not stored. They are calculated from the catalogue order, so adding or removing an album automatically updates later positions.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/catalogue?q=search` | Browse or search the catalogue |
| POST | `/api/albums` | Add an album |
| DELETE | `/api/albums/:id` | Remove an album |

## Sorting rules

- People are sorted by their final word, normally the surname.
- Groups are sorted by their first significant word; leading `The`, `A`, and `An` are ignored.
- A manually entered sorting key always overrides the automatic rule.
- Album titles are sorted literally: `The Art of Loving` sorts under **T**.
- Matching is case-insensitive and accent-insensitive.
