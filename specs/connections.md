# Source connections

The browser lists only the configured entries assigned to the signed-in Supabase user. Listing exposes the title, type and scope description. It does not open a file, bucket or database. The user picks an entry in Sources, sees the destination project, and chooses **Approve connection**. WillDo reads the scope once and saves the snapshot in that project. Removing the source excludes it from future retrieval.

| Source | Where it can live | Scope and evidence locator |
| --- | --- | --- |
| Paste / single file | Browser | Named text source or .txt/.md file. Each reference records character offsets. |
| Device folder | Browser | The selected folder and descendants. Only .txt, .md and .csv files are read after approval. Relative file path and exact passage. |
| Folder connection | API host, read-only cloud or network mount | The configured directory tree. Hidden entries and symlinks are skipped. Relative path and passage. |
| S3 | Cloud | Bucket and prefix, using the API host's AWS credentials. Key and passage. Give its role ListBucket on the prefix and GetObject on matching objects. |
| SQLite | Local or mounted on API host | Read-only database file, configured table, key and columns. Table / key and row text. |
| PostgreSQL | Local, cloud or server reachable by API | Configured schema, table/view, key and columns. Read-only transaction, connection and statement timeouts. Table / key and row text. |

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

Each connection counts as one of ten sources per project. A snapshot holds up to 100 supported files or rows and 240,000 UTF-8 bytes including separators. Oversized scopes fail visibly. The folder walker also bounds traversal to 3,000 entries. Re-approving an existing catalog entry reuses the saved source. For a fresh snapshot, remove it and approve it again. Past chat and output references keep their saved excerpts.
