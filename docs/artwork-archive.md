# Artwork Archive collection

Artwork Archive is collected from a normal browser session because its listing flow is not suitable for the scheduled GitHub runner.

**Artwork Archive browser export** (`tools/artwork-archive-collector.js`) → **Import** (`tools/Import Latest Artwork Archive.cmd`) → **Google Sheet review** → **GitHub Actions → Refresh opportunities** (`source` = `all`).

## Collect an export

Open the Artwork Archive call-for-entry page in Chrome, then use either method:

1. In DevTools (`F12`), create a reusable **Sources > Snippets** snippet containing `tools/artwork-archive-collector.js`, then run it with `Ctrl+Enter`.
2. Run `tools/Copy Artwork Archive Collector Bookmarklet.cmd`, create a bookmark, and paste the copied value into its URL field. Click the bookmark from the call-for-entry page.

The collector requests one page at a time with a two-second gap. It keeps each detail page URL as `source_url`, uses the external **Learn More** destination as the public link, and downloads `nova-artwork-archive-YYYY-MM-DD.json`. Entries without an external destination are reported and skipped.

If Artwork Archive responds with HTTP 429, the collector logs the wait time in the Console and retries that page up to twice. Keep the tab open while it waits. It follows the server's `Retry-After` header, or waits one minute and then two minutes if the server gives no usable delay. If a page is still rate-limited or the server asks for a wait longer than five minutes, the collector stops without downloading an export and tells you how long to wait before starting a new run.

## Import and review

On Windows, run `tools/Import Latest Artwork Archive.cmd` directly from the checkout. On a new computer, install the project dependencies with `npm ci` before the first import. The launcher uses `GOOGLE_SERVICE_ACCOUNT_JSON` when set. Otherwise, it selects the newest `nova-opportunities-*.json` service-account key in Downloads and validates it before use. The PowerShell script also accepts `-ExportPath`, `-KeyPath`, and `-DryRun` for explicit control.

The sync command automatically selects the newest matching export in Downloads, including duplicate filenames such as `(1)`:

```text
npm run sync-opportunities -- --source artwork_archive --dry-run
npm run sync-opportunities -- --source artwork_archive
```

To choose a file explicitly:

```text
npm run sync-opportunities -- --source artwork_archive --artwork-archive-export "C:\path\to\export.json"
```

## Publish

Review the imported rows in the Google Sheet. Then open **Actions → Refresh opportunities → Run workflow**, choose `all` for **source**, and run the workflow to regenerate the public catalogue from approved rows.
