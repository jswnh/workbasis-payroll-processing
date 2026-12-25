---
name: commit-message
description: Suggest a concise commit message for completed repository changes when reporting finished work or when the user is preparing to commit or push.
---

# Commit message suggestions

When a task changes files, include one suggested commit message in the final response. Base it on the actual completed changes, using the repository's recent commit style when available. Keep it concise and specific; use a conventional prefix such as `feat:`, `fix:`, `docs:`, or `chore:` when that fits.

Show the message in a code span so the user can copy it. Do not create a commit or push unless the user explicitly asks. If the user asks for a commit message only, return the message without implying any repository action.
