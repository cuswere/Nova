# Feedback endpoint

The feedback form posts URL-encoded fields to the Google Apps Script web app configured in `feedback.html`. The script checks the `confirm-existence` honeypot field and emails the message and optional name to `info@praxisartcenter.com` using MailApp. The deployment account's [Apps Script quota](https://developers.google.com/apps-script/guides/services/quotas) applies to these emails, independently of Resend.

1. Open the Apps Script project for Nova's existing feedback web app. In the original feedback spreadsheet, choose **Extensions > Apps Script**.
2. Replace the old handler with [feedback-apps-script.gs](../tools/feedback-apps-script.gs) and save. Authorize the new MailApp permission using the deployment account.
3. In **Deploy > Manage deployments**, edit the existing web app and deploy a new version. Keep **Execute as** set to **Me** and **Who has access** set to **Anyone**. Updating the existing deployment preserves the `/exec` URL.
4. Publish Nova. The email handler also accepts submissions from cached copies of the old form.

The spinner runs for at least 800 ms on a successful submission. The thank-you animation waits for `{ "ok": true }` from the endpoint. A network error or rejected submission leaves the form intact and shows an error.
