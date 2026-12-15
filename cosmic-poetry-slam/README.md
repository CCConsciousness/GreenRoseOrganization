# Cosmic Poetry Archive publication workflow

This repository is public. Never commit private submissions, email addresses, contact details, or unapproved poems. Keep intake in a private mailbox. Only add a poem to archive.json after editorial review and documented permission for public publication (and guardian permission where appropriate).

Published poem fields: id, title, penName, text, approved: true, publicationConsent: true, optional performanceUrl (HTTPS, authorized recording). Event fields: id, title, date, details, published: true. Use unique IDs. The archive filters by pen name and text. Empty arrays are intentional until real approved material is available.

No authenticated administrator interface or private submission database is implemented yet. Do not treat client-side flags as access control. Repository write permissions control publication.
