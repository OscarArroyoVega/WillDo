# Source connections

The browser lists only the configured entries assigned to the signed-in Supabase user. Listing exposes the title, type and scope description. It does not open a file, bucket or database. The user picks an entry in Sources, sees the destination project, and chooses **Approve connection**. WillDo reads the scope once and saves the snapshot in that project. Removing the source excludes it from future retrieval.

| Source | Where it can live | Scope and evidence locator |
| --- | --- | --- |
| Paste / single file | Browser | Named text source or .txt/.md file, up to 50,000 characters. Each reference records character offsets. |
| YouTube video | YouTube, fetched by the API host | One public video's captions, fetched from its link. Only the transcript text is saved. Transcript timestamp ("Transcript at 12:34") and exact passage. |
| Device folder | Browser | The selected folder and descendants. Only .txt, .md and .csv files are read after approval. Hidden files and folders are skipped. Relative file path and exact passage. |
| Folder connection | API host, read-only cloud or network mount | The configured directory tree. Only .txt, .md and .csv files are read. Hidden entries and symlinks are skipped. Relative path and passage. |
| S3 | Cloud | Bucket and prefix, using the API host's AWS credentials. Only .txt, .md and .csv objects are read. Key and passage. Give its role ListBucket on the prefix and GetObject on matching objects. |
| SQLite | Local or mounted on API host | Read-only database file, configured table, key and columns. Table / key and row text. |
| PostgreSQL | Local, cloud or server reachable by API | Configured schema, table/view, key and columns. Read-only transaction, connection and statement timeouts. Table / key and row text. |

## Add source layout

**Add a source** sits at the top of Sources, above the source list, and always shows the source types (see the design specification): Text file, Folder, YouTube, Copied text, then the owner's connections if any are published. Docs and Slides (Google Drive) and Website come last, shown as "Coming soon", and cannot be picked. Picking a type opens its form. Nothing is read or imported until the user approves in that form.

## YouTube videos

The user pastes the video link and chooses **Approve source**. The server accepts watch, short (`youtu.be`), Shorts, embed and live links. It fetches the video's captions, keeps their timestamps, groups the lines into sections, and saves the snapshot with the video's title and a link back to it. It takes the captions in the language spoken in the video. A video can list captions in many languages, including automatic ones for dubbed audio, so the first in the list is often a translation (Arabic comes first alphabetically). The spoken language is the one YouTube marks as the default track, or the only automatic track. Captions a person wrote in that language are preferred, then the automatic ones. When neither sign is present, written captions come before automatic ones and English before other languages. The server logs which track it used and which were available. No AI model is involved in fetching the transcript.

The fetch is unofficial. YouTube offers no public service for reading another channel's captions, so the server asks YouTube's player service the way its Android app does, which is the method open-source transcript tools use. This is outside YouTube's terms for automated access, it can stop working without notice, and YouTube often refuses it from cloud servers. It was verified from a home network only. The code is in `gateway/lib/youtubeCaptions.js`, on its own, so it can be replaced by a paid transcript service.

When the fetch fails, the form shows the reason and offers a transcript box. The user can paste the transcript copied from YouTube's **Show transcript** panel or from a subtitle file. In that case nothing is fetched except the video's title, which comes from YouTube's public embed service (oEmbed). A pasted transcript without timestamps is cited by part number ("Transcript part 3") instead of by time. A video without captions, a private or age-restricted video, and a link YouTube does not recognise are all refused with a clear message, and nothing is saved.

A video can be added once per project. To refresh its transcript, remove the source and add it again.

## Owner configuration

Point `WILLDO_CONNECTORS_FILE` at a private JSON file on the API host. The following entries are examples. Replace the user UUID with the Supabase Auth user ID, choose a unique ID per connection, and describe exactly the scope the person will approve. The key must uniquely identify a row. A view can narrow the dataset to the approved rows. Credentials belong in the server environment or host identity.

```json
[
  {"id":"briefs","title":"Research briefs","kind":"folder","path":"/mnt/research/briefs","scope":"Text documents under Research/Briefs","users":["USER_UUID"]},
  {"id":"archive","title":"Interview archive","kind":"s3","bucket":"example-research","prefix":"interviews/","region":"eu-west-1","scope":"Objects under interviews/","users":["USER_UUID"]},
  {"id":"lab","title":"Lab readings","kind":"sqlite","path":"/srv/lab.sqlite","table":"readings","key":"id","columns":["value","unit"],"scope":"readings: id, value, unit","users":["USER_UUID"]},
  {"id":"sales","title":"Sales totals","kind":"postgres","dsnEnv":"SALES_READONLY_URL","schema":"reports","table":"approved_sales","key":"month","columns":["total"],"scope":"reports.approved_sales: month and total","users":["USER_UUID"]}
]
```

For a laptop-only database, run the API where it can read the file or reach Postgres. A hosted API can use a network mount or a private database connection. Configure the database login with SELECT on the named relation. The browser never supplies a filesystem path, SQL statement, bucket credentials or connection string.

## Snapshot limits

Each connection counts as one of ten sources per project. A snapshot holds up to 100 supported files or rows and 240,000 UTF-8 bytes including separators. Oversized scopes fail visibly, and so does a scope with no readable text. Pasted text and single files are not counted this way: each holds up to 50,000 characters. The folder walker also bounds traversal to 3,000 entries. A YouTube transcript is cut into at most 100 timestamped sections, so only the 240,000-byte limit applies to it. Re-approving an existing catalog entry reuses the saved source. For a fresh snapshot, remove it and approve it again. Past chat and output references keep their saved excerpts.
