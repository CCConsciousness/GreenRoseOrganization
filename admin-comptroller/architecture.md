# Green Rose Master Administration Comptroller

Status: design baseline; not deployed or authenticated.

## Intake
Support individual and bulk files, ZIP application packages, source, images, sprites, maps, audio, video, documents, books, URLs, configuration and development requests. Capture target application, category, destination, title, description, tags, version, license, visibility and requested operation.

## Security boundary
Public GitHub Pages must not host privileged credentials or private uploads. Use a separately authenticated server-side service with verified administrator identity, explicit repository/path allowlists, short-lived GitHub App installation credentials, rate limits and audit records. Deny House of Ra repositories and paths. Deny by default. Never accept client-supplied repository authorization. No secrets in URLs or browser storage.

## Pipeline
Authenticate -> authorize -> stage privately -> validate type, size and checksum -> inspect archives for traversal, symlinks and decompression bombs -> scan for malware and secrets -> classify -> preview destination -> create isolated branch and commit -> test -> approve executable changes -> publish -> verify deployment -> record audit and rollback reference. Never execute uploaded code during intake. Private materials must never enter public repositories.

## Implementation gates
1. Verify existing identity provider and backend access.
2. Implement authenticated staging and authorization tests.
3. Build mobile intake interface and application registry.
4. Integrate scoped publishing, deployment status and rollback.
5. Verify end-to-end with harmless test asset before enabling production uploads.
