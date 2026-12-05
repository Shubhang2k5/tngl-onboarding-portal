# Apps Script setup

Add the `.gs` files in this directory to the spreadsheet-bound Apps Script project. The roster continues to store candidate operations as JSON in `OperationsJSON`.

For document uploads, set the script property `TNGL_DOCUMENT_FOLDER_ID` to the ID of a restricted Drive folder. The upload action rejects folders shared with anyone or anyone-with-the-link, accepts PDF/JPEG/PNG files up to 5 MB, and stores only Drive file IDs and metadata in the roster. Authorize the project for Drive access when prompted.

For HR authentication and email replies, set these Apps Script Script Properties (`Project Settings -> Script properties`):
- `TNGL_HR_PASSCODE`: Required HR & Ops portal passcode (never hardcode in source files).
- `HR_REPLY_TO_EMAIL`: Optional reply-to email address for outgoing onboarding and ticket emails.

Deploy the web app only to the intended organization/users. The upload action validates that the candidate token exists in the roster, but this token check is not a substitute for restricting access to the web app.
