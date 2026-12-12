# GAS Flicks

Photography and videography portfolio hosted by Vercel. The public frontend is static HTML, CSS, and JavaScript. Vercel Functions serve the album catalog and protected editor.

## Manage albums

Open `/admin/` and sign in with the admin username and password. Add, edit, delete, and reorder albums. Each album has a cover and ordered gallery. Click Save changes to publish. The editor uses a server-side scrypt password hash, an 8-hour signed HttpOnly cookie, same-origin POST checks, and a Vercel Blob store connected through `BLOB_READ_WRITE_TOKEN`. The password hash and session secret are production environment secrets, never source files.

Use compressed images under 3 MB. Vercel Hobby Blob currently includes 1 GB of storage, 10 GB of monthly transfer, 10,000 simple operations, and 2,000 advanced operations. Hobby usage stops at the limits instead of charging overages. Keep this deployment personal and non-commercial. Avoid raw camera files, private client galleries, and large videos.

The initial catalog is in `api/_shared.js`. Once saved from the editor, `albums/catalog.json` in Blob becomes authoritative. Uploaded images remain in Blob even if removed from an album; use the Vercel Storage dashboard to delete unused files and recover space.

## Run locally

For local function development, run `npm install` and `vercel dev` in this directory with the linked project's development environment variables. Vercel uses `vercel.json` to serve public interior routes from `index.html`.

The original GAS Flicks homepage was archived on April 10, 2025. The names and introductory copy here are based on that capture. Individual project images were not available in the archive and should be added from the original files.
