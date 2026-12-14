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

## Rules
- AI replies carry projects as fenced code blocks (html page, or `lang:path` files for plugins) parsed by src/lib/project.ts — keep the system prompt in src/routes/api/chat.ts and the parser in sync.
- Published sites are served raw from /site/$slug through a narrowly scoped public HTML lookup; direct table reads remain owner-scoped.
