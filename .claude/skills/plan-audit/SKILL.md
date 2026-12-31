---
name: plan-audit
description: Before building anything bigger than one small fix in HUSHFALL. A one-page check of what changes, what can break and which test would fail, instead of a long plan.
---
# Before building

Write the answers in ten lines or fewer. No round of reviewers: the owner runs those.

1. **What was asked?** In the owner's own words. A new mechanic, gun or creature they have not agreed to is asked for in one sentence first.
2. **Is there a simpler idea than the one on the table?** Say so now, with a recommendation.
3. **What does it touch?** Name the files. Read the `.claude/rules/` page of each part. A file over 1,000 lines gets no longer: carve the piece out.
4. **What else reads those?** `git grep` the names: saves, the bot, captions, the journal, the minimap, a level played again.
5. **What could go wrong for the player?** Stuck, soft-locked, unseen, unheard, unfair on Easy, slow on a weak machine, an old save.
6. **Which test would fail if it were wrong?** If none, write it first and see it fail.
7. **What must be seen or heard by a person?** Plan the `look`; a tune or sound goes to the owner before it goes in.
8. **What needs their word?** Money, deleting, a push to `main`, a browser or graphics-card job, a liked layout. Everything else is yours to decide.
