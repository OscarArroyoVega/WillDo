# Spec Delta

## Purpose

Defines how a source gets into a project: what a user can see before approving, what is read after approval, how each kind of source is scoped and cited, and the limits of a saved snapshot.

## ADDED Requirements

### Requirement: Catalog listing shows only the user's own entries
The system SHALL list only the catalog entries that the owner assigned to the signed-in user. For each entry the listing SHALL show its title, its kind and its scope description, and nothing else.

#### Scenario: Entry assigned to the user
- **WHEN** a signed-in user opens Sources and the catalog has an entry assigned to them
- **THEN** the entry is listed with its title, kind and scope description

#### Scenario: Entry assigned to someone else
- **WHEN** the catalog has an entry that is not assigned to the signed-in user
- **THEN** that entry is not listed for them

### Requirement: Listing never reads the source
Listing the catalog SHALL NOT open a file, a bucket or a database.

#### Scenario: Catalog is loaded
- **WHEN** the catalog is listed for a user
- **THEN** no file, bucket or database behind any entry is opened

### Requirement: Nothing is imported before approval
The system SHALL NOT read or import a source until the user approves it in that source's form. Before approving, the user SHALL see which project the source will go into.

#### Scenario: User approves a connection
- **WHEN** the user picks a catalog entry, sees the destination project and chooses **Approve connection**
- **THEN** the system reads the entry's scope and saves it as a source in that project

#### Scenario: User opens a form and does not approve
- **WHEN** the user picks a source type and closes its form without approving
- **THEN** nothing is read and the project's sources are unchanged

#### Scenario: Source type marked "Coming soon"
- **WHEN** the user tries to pick Docs and Slides (Google Drive) or Website
- **THEN** the type cannot be picked and no form opens

### Requirement: A source is a snapshot
On approval the system SHALL read the scope once and save the result as a snapshot in that project. Later changes to the original SHALL NOT change the saved snapshot.

#### Scenario: Original changes after import
- **WHEN** a file or row changes after its source was approved
- **THEN** the project keeps the text that was saved at approval

#### Scenario: User wants a fresh snapshot
- **WHEN** the user removes a source and approves the same connection again
- **THEN** the scope is read again and a new snapshot is saved

### Requirement: Re-approving a catalog entry reuses the saved source
When a catalog entry is already a source in the project, approving it again SHALL reuse the saved source and SHALL NOT read the scope again.

#### Scenario: Entry approved twice
- **WHEN** the user approves a catalog entry that is already a source in this project
- **THEN** the existing source is kept and no new snapshot is taken

### Requirement: Removing a source ends its use for new answers
After a source is removed, the system SHALL NOT use it for retrieval. Chat answers and outputs created earlier SHALL keep the excerpts they saved.

#### Scenario: Question after removal
- **WHEN** a source is removed and the user asks a new question
- **THEN** the removed source is not used as evidence

#### Scenario: Earlier answer cites the removed source
- **WHEN** an answer or an output created before the removal cites that source
- **THEN** its saved excerpt is still shown

### Requirement: Pasted text and single files
The system SHALL accept pasted text as a named source, and a single `.txt` or `.md` file chosen in the browser. Each reference to such a source SHALL record the character offsets of the passage.

#### Scenario: Reference to pasted text
- **WHEN** an answer cites a passage from a pasted or uploaded text source
- **THEN** the reference records where the passage starts and ends in that source

### Requirement: Device folder
For a folder chosen on the user's device, the scope SHALL be that folder and everything under it. After approval the system SHALL read only `.txt`, `.md` and `.csv` files. A reference SHALL show the file's path relative to the folder and the exact passage.

#### Scenario: Folder with mixed file types
- **WHEN** the user approves a device folder that holds `.md`, `.csv` and other files
- **THEN** only the `.txt`, `.md` and `.csv` files are read

#### Scenario: Reference to a folder file
- **WHEN** an answer cites a file from a device folder
- **THEN** the reference shows the relative file path and the exact passage

### Requirement: Folder connection
For a folder connection, the scope SHALL be the configured directory tree on the API host, including a read-only cloud or network mount. Hidden entries and symlinks SHALL be skipped. A reference SHALL show the relative path and the passage.

#### Scenario: Tree contains a hidden file and a symlink
- **WHEN** a folder connection is approved and its tree holds a hidden file and a symlink
- **THEN** neither is read

#### Scenario: Reference to a connected folder file
- **WHEN** an answer cites a file from a folder connection
- **THEN** the reference shows the relative path and the passage

### Requirement: S3 connection
For an S3 connection, the scope SHALL be the configured bucket and prefix, read with the API host's AWS credentials. A reference SHALL show the object key and the passage.

#### Scenario: Object outside the prefix
- **WHEN** an S3 connection is approved
- **THEN** only objects under the configured prefix are read

#### Scenario: Reference to an object
- **WHEN** an answer cites an S3 object
- **THEN** the reference shows the object key and the passage

### Requirement: SQLite connection
For a SQLite connection, the scope SHALL be the configured table, key and columns of a database file on the API host, opened read-only. A reference SHALL show the table and key, and the row text.

#### Scenario: Reference to a row
- **WHEN** an answer cites a row imported from SQLite
- **THEN** the reference shows the table, the row's key and the row text

#### Scenario: Import does not write
- **WHEN** a SQLite connection is approved
- **THEN** the database file is opened read-only and is not changed

### Requirement: PostgreSQL connection
For a PostgreSQL connection, the scope SHALL be the configured schema, table or view, key and columns. The read SHALL run in a read-only transaction with connection and statement timeouts. A reference SHALL show the table and key, and the row text.

#### Scenario: Reference to a row
- **WHEN** an answer cites a row imported from PostgreSQL
- **THEN** the reference shows the table, the row's key and the row text

#### Scenario: Slow query
- **WHEN** the read runs past the statement timeout
- **THEN** the import stops and the failure is shown to the user

### Requirement: The browser never supplies access details
The browser SHALL NOT supply a filesystem path, a SQL statement, bucket credentials or a connection string. Paths, tables, credentials and connection strings SHALL come only from the owner's configuration on the API host.

#### Scenario: Request names its own path
- **WHEN** a request from the browser tries to name a filesystem path, a SQL statement or a connection string for an import
- **THEN** the system does not use it

### Requirement: The owner publishes connections in a private catalog
Connections SHALL be defined by the owner in a private catalog on the API host. Each entry SHALL have a unique ID, a title, a kind, a scope description and the list of users it is assigned to. Credentials SHALL be kept in the server environment or the host's identity, not in the browser.

#### Scenario: Owner assigns an entry to a user
- **WHEN** the owner adds an entry to the catalog and lists a user in it
- **THEN** that user sees the entry in Sources and no other user does

### Requirement: YouTube video from its link
The system SHALL add one public YouTube video as a source from its link when the user chooses **Approve source**. It SHALL accept watch, short (`youtu.be`), Shorts, embed and live links.

#### Scenario: Short link
- **WHEN** the user pastes a `youtu.be` link and approves
- **THEN** the video's transcript is saved as a source in the project

#### Scenario: Link YouTube does not recognise
- **WHEN** the user approves a link that is not a recognised YouTube video link
- **THEN** the system refuses with a clear message and saves nothing

### Requirement: What is saved from a video
For a video the system SHALL save only the transcript text, cut into timestamped sections, together with the video's title and a link back to it. A reference SHALL show the transcript timestamp, such as "Transcript at 12:34", and the exact passage.

#### Scenario: Reference to a video
- **WHEN** an answer cites a passage from a video
- **THEN** the reference shows the transcript timestamp and the exact passage

#### Scenario: Only text is kept
- **WHEN** a video is approved
- **THEN** the transcript text, the title and the link are saved, and no audio or video is saved

### Requirement: Captions are taken in the spoken language
The system SHALL take captions in the language spoken in the video: the track YouTube marks as default, or the only automatic track. In that language, captions written by a person SHALL be preferred over automatic ones. When neither sign is present, written captions SHALL come before automatic ones and English before other languages.

#### Scenario: Video lists many translated tracks
- **WHEN** a video lists captions in many languages and marks one track as the default
- **THEN** the default track's language is used, not the first language in the list

#### Scenario: Written and automatic captions in the spoken language
- **WHEN** the spoken language has both written and automatic captions
- **THEN** the written captions are used

#### Scenario: No sign of the spoken language
- **WHEN** no track is marked default and there is not exactly one automatic track
- **THEN** written captions are chosen before automatic ones, and English before other languages

### Requirement: The transcript fetch uses no AI model and is logged
Fetching a transcript SHALL NOT involve an AI model. The server SHALL log which caption track it used and which tracks were available.

#### Scenario: Transcript fetched
- **WHEN** a video's captions are fetched
- **THEN** the server log names the track used and the tracks available, and no model request is made

### Requirement: Pasted transcript when the fetch fails
When the caption fetch fails, the form SHALL show the reason and offer a box for a pasted transcript. With a pasted transcript, the system SHALL fetch nothing except the video's title from YouTube's public embed service.

#### Scenario: Fetch is refused
- **WHEN** YouTube refuses the caption fetch
- **THEN** the form shows the reason and offers the transcript box

#### Scenario: User pastes a transcript
- **WHEN** the user pastes a transcript and approves
- **THEN** the pasted text is saved as the source and only the video's title is fetched

### Requirement: Videos that cannot be added
The system SHALL refuse a video without captions, and a private or age-restricted video, with a clear message. Nothing SHALL be saved.

#### Scenario: Video has no captions
- **WHEN** the user approves a video that has no captions
- **THEN** the system refuses with a clear message and saves nothing

#### Scenario: Private or age-restricted video
- **WHEN** the user approves a private or age-restricted video
- **THEN** the system refuses with a clear message and saves nothing

### Requirement: A video is added once per project
A video SHALL be a source in a project at most once. To refresh its transcript, the user removes the source and adds the video again.

#### Scenario: Same video twice
- **WHEN** the user approves a video that is already a source in this project
- **THEN** the system refuses and the existing source is unchanged

### Requirement: Ten sources per project
A project SHALL hold at most ten sources. Each connection SHALL count as one source.

#### Scenario: Project is full
- **WHEN** a project has ten sources and the user approves another
- **THEN** the system refuses and no source is added

### Requirement: Snapshot size limits
A snapshot SHALL hold at most 100 supported files or rows and at most 240,000 UTF-8 bytes including separators. A folder read SHALL also stop after 3,000 entries. A scope over any limit SHALL fail visibly and SHALL NOT be saved in part.

#### Scenario: Too many files or rows
- **WHEN** an approved scope holds more than 100 supported files or rows
- **THEN** the import fails with a message and no source is saved

#### Scenario: Too much text
- **WHEN** an approved scope holds more than 240,000 UTF-8 bytes
- **THEN** the import fails with a message and no source is saved

#### Scenario: Very large folder tree
- **WHEN** a folder read passes 3,000 entries
- **THEN** the import fails with a message and no source is saved

### Requirement: Transcript section limit
A YouTube transcript SHALL be cut into at most 100 timestamped sections, so that only the 240,000-byte limit can stop it.

#### Scenario: Very long video
- **WHEN** a long video's transcript is saved
- **THEN** it has at most 100 sections, and it is refused only if its text is over 240,000 UTF-8 bytes
