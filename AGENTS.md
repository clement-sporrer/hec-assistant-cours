<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Project rules
- All recommendation logic lives in the external n8n workflow; the frontend only collects input and renders backend responses (never compute or fake scenarios locally).
- n8n is called only through the server function in src/lib/assistant-n8n.functions.ts using N8N_WEBHOOK_URL + N8N_AUTH_HEADER_NAME/N8N_AUTH_HEADER_VALUE, so secrets never reach the browser.
