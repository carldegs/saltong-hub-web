# Achievements build plan

What to build, in what order, and how each piece ships. The rules, data model, and screens are in the [technical design](achievements.md). This file is written so the whole build can run without stopping for questions. When the two files disagree, this one wins.

## How the run works

1. Work through the pull requests below from 1 to 21, in order. Each one branches from the one before it.
2. Finish a PR completely before starting the next: code, tests, checks, screenshots, push, and draft PR.
3. Don't ask questions. Use the [decisions already made](#decisions-already-made). For anything new, pick the option closest to the design, and list it in the PR under **Choices I made**.
4. Keep a log in `../achievements-run/progress.md` (outside the repo): the current PR, each finished PR's link and commit, and anything parked. Read it first when resuming.
5. At the end, review the whole stack once, fix each finding in the PR it belongs to, and report.

### What the run may do

- Create `achievements/*` branches from `main`, commit, and push them, including force-pushing those branches when the stack is rebased (`--force-with-lease`).
- Open draft PRs and edit their descriptions.
- Push screenshots to the `pr-assets/achievements` branch.
- Install the repo's existing packages, and run a local Supabase and a local copy of the app.

### What the run must not do

- Merge a PR, turn on auto-merge, or push to `main`.
- Connect to or migrate a hosted database, or change Vercel or Supabase settings.
- Turn a feature on for players.
- Use real player data in tests or screenshots, or sign in on a Vercel preview, which may use the live database.
- Edit `src/lib/supabase/types.ts` by hand.
- Add a package, unless the design can't be built without it. Say why in the PR.
- Touch other branches, worktrees, or local databases.

### When something goes wrong

- **A check fails:** fix the cause. Never skip, delete, or loosen a test to get past it.
- **Still failing after three different fixes:** park the PR. Push it as a draft titled `[Parked]` with the exact error, then continue from the last good PR with everything that doesn't need it. The **Needs** column shows what does.
- **`main` moves:** don't chase it. Rebase the stack once, at the end.
- **Stop the whole run only if** the app or a script points at a database that isn't on this computer, GitHub access fails, or the computer runs out of disk space.

## Decisions already made

| Question                                   | Decision                                                                                                                                                                                                                                                |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Badge names                                | The names in the technical design are final. Any badge not renamed there keeps its name, including the Hex Bathala streaks.                                                                                                                             |
| 100 first guesses                          | Keep it, as **Hmmm?**                                                                                                                                                                                                                                   |
| Red dot on new badges                      | Not at launch. Leave it off the screens.                                                                                                                                                                                                                |
| First Bathala for Sudoku                   | Not added. The catalog stays at 132.                                                                                                                                                                                                                    |
| Hex all-badges page                        | Same layout as Classic.                                                                                                                                                                                                                                 |
| Best badges on the profile                 | Show the rarest first: highest tier, then most recent. At most one badge per achievement type.                                                                                                                                                          |
| Where saves are checked                    | In a Next.js server action for each game, because Sudoku and Mathinik puzzles are generated in TypeScript. The action then calls one database function that saves the round and awards badges in the same transaction. Only the server key can call it. |
| Who the player is                          | Always taken from the session on the server, never from the request.                                                                                                                                                                                    |
| Live or Vault                              | Decided on the server when it first accepts the result, using Philippine time. Retries keep the first answer.                                                                                                                                           |
| Saltong guesses                            | The server checks length, letters, guess count, and that earlier guesses haven't changed. The dictionary check stays in the browser.                                                                                                                    |
| Past rounds                                | Count only when the saved guesses or words match the real puzzle and prove the result. They are awarded with the player’s next win in that game. There is no backfill.                                                                                  |
| Guests                                     | Nothing changes. Their progress stays in the browser and earns no badges.                                                                                                                                                                               |
| Unsaved local Sudoku and Mathinik progress | A player who signs in and finishes a round can save that round. It can't earn a no-hints badge. Older finished rounds are not imported.                                                                                                                 |
| Existing Saltong stats                     | Keep the current stats table and how it updates. Badges read saved rounds, not stats.                                                                                                                                                                   |
| A failed save                              | Keep the result on the device, show that it isn't saved, and offer a retry. Never announce a badge before the save succeeds.                                                                                                                            |

## Feature switches

Three switches, read on the server, all off by default. With them off, the app behaves as it does today, even if the new migrations haven't been applied. That makes PRs 1–20 safe to merge in order.

| Switch                       | Turns on                                                      |
| ---------------------------- | ------------------------------------------------------------- |
| `ACHIEVEMENTS_SAVES_ENABLED` | The checked save path for every game, and awarding badges     |
| `ACHIEVEMENTS_UI_ENABLED`    | Achievements pages, new profile, unlock messages, and sharing |
| `PUBLIC_PROFILES_ENABLED`    | The profile visibility setting and public profiles            |

Each is `true` for everyone, or off when empty. The two screen switches also accept a list of player IDs, separated by commas, for trying them on a few players. Saves stay on or off for everyone.

## The pull requests

Branches are named `achievements/NN-name`. **DB** marks a PR with a migration. Aim for 500 changed lines or fewer, not counting tests, migrations, and generated types. If a PR grows past about 800, split it into `NNa` and `NNb`.

### Foundation

| #   | Branch                   | What's in it                                                                                                                                    | Needs | Screenshots                                          |
| --- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ---------------------------------------------------- |
| 1   | `01-plan`                | The technical design with final names, and this plan                                                                                            | –     | Main icon set and Achievements page, from the design |
| 2   | `02-round-access` **DB** | Tighten who can read and write saved rounds and stats, for every game. Leaderboards keep working through functions that check group membership. | –     | Group and global leaderboards, unchanged             |
| 3   | `03-test-data`           | Three made-up players (new, regular, and nearly everything earned) and sample puzzles in `supabase/seed.sql`, plus the three switches           | 2     | Today's profile for the regular test player          |
| 4   | `04-badge-catalog`       | All 132 badges in code: stable ID, name, rule, game, tier, and number                                                                           | –     | None; a table of badge counts per game               |
| 5   | `05-badge-art`           | One badge component: shape per game, symbol per feat, number in the shape, dark-to-light tiers, locked state                                    | 4     | Every badge, light and dark; 24, 48, and 96 px sizes |

### Saving and awarding

| #   | Branch                     | What's in it                                                                                                                                | Needs        | Screenshots                                   |
| --- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | --------------------------------------------- |
| 6   | `06-awards-db` **DB**      | `user_achievements`, the rule catalog, and the evaluator, with the Saltong rules                                                            | 3, 4         | None; a diagram of a save becoming a badge    |
| 7   | `07-saltong-saves`         | Checked saves for Classic, Mini, and Max                                                                                                    | 6            | A finished round, switch off and on           |
| 8   | `08-hex-awards-db` **DB**  | Hex rank times, pangram counts, and Hex rules                                                                                               | 6            | None; a table of rank cutoffs tested          |
| 9   | `09-hex-saves`             | Checked saves for each Hex word and for revealing answers. Fast typing can't lose a word.                                                   | 8            | A round in play and after revealing           |
| 10  | `10-sudoku-saves` **DB**   | Account saves and rules for Sudoku                                                                                                          | 6            | A solved puzzle, and the failed-save message  |
| 11  | `11-sudoku-hints` **DB**   | Record a hint before showing it, and the no-hints badges                                                                                    | 10           | A hint in use                                 |
| 12  | `12-mathinik-saves` **DB** | Account saves, equation checking, the operation count, and rules for Mathinik                                                               | 6            | An exact solve                                |
| 13  | `13-hub-rules` **DB**      | Both sweeps, sweep streaks and counts, and Hub Explorer. Checks that the app and database list the same 132 badges.                         | 7, 9, 10, 12 | None; a table of badges per game in each list |
| 14  | `14-backfill`              | Let the achievements screens and public profiles be tried on a list of players first. The branch keeps the name of the backfill it replaced | 3            | None                                          |

### Screens

| #   | Branch                      | What's in it                                                             | Needs       | Screenshots                                    |
| --- | --------------------------- | ------------------------------------------------------------------------ | ----------- | ---------------------------------------------- |
| 15  | `15-achievements-page`      | The Achievements page: total, today's sweeps, and a card per game        | 5, 13       | New, regular, and nearly complete players      |
| 16  | `16-badge-pages`            | All badges in one game, and the page for one badge                       | 15          | Classic and Hex lists; earned and locked badge |
| 17  | `17-profile`                | The redesigned profile with best badges                                  | 15          | Before and after; new and regular players      |
| 18  | `18-unlock-messages`        | The unlock card in every game's results, and the Hex message during play | 7, 9–13, 16 | One badge, several badges, and the Hex message |
| 19  | `19-sharing`                | Share sheet, image, and text                                             | 16, 18      | Share sheet, and each kind of shared image     |
| 20  | `20-public-profiles` **DB** | The Private or Public setting, and public profile and Achievements pages | 15–17       | The setting; owner and visitor views           |

### Last, and merged later

| #   | Branch                      | What's in it                                                             | Needs | Screenshots                      |
| --- | --------------------------- | ------------------------------------------------------------------------ | ----- | -------------------------------- |
| 21  | `21-close-old-saves` **DB** | Stop browsers from writing rounds directly, and remove the old save code | 7, 9  | A finished Saltong and Hex round |

PR 21 must wait until the checked saves have been on for a week. Merging it sooner would stop signed-in players from saving. Keep it a draft, with that warning as its first line.

## Done means

Every PR passes all of these before it's pushed. Run independent checks at the same time.

- `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm lint`, and `pnpm build`.
- **Migration PRs:** all migrations apply from an empty database, `supabase test db` passes, and `pnpm supabase:typegen` leaves no uncommitted difference.
- **New tables and functions:** tests show that a player can't read or change another player's data, and a signed-out visitor can't read or write any. New functions can't be called from a browser unless they're meant to be.
- **Save PRs:** tests cover a win, a loss, a retry, two saves at once, a changed earlier guess, and a result just before and after midnight in the Philippines. Each save is also played through in the browser.
- **Switches off:** each save PR is played with the switch off against a database without the new migrations.
- **Rules:** tests cover one below, exactly at, and one above each kind of threshold.
- **Screens:** checked at 375 px and desktop, in light and dark, with no sideways scrolling, working keyboard focus, and labels for screen readers. Each is compared side by side with its design.
- The full diff is read once before pushing, for leftovers and anything private.

The [verification list](achievements.md#verification-before-release) in the technical design still applies. Cover each item in the PR that builds it, and check the whole list after PR 20.

## Local setup

- Work in `.worktrees/achievements`. Leave the main checkout alone.
- Its `.env.local` holds only the local Supabase address and keys, the public dictionary address, and the switches. Never copy the other `.env.local`, which points at a hosted database.
- Before any seed, test, or screenshot run, confirm that the Supabase address is `127.0.0.1` or `localhost`, and stop if it isn't.
- Start Supabase without the services this work doesn't use: `-x studio,imgproxy,logflare,vector,edge-runtime,realtime,storage-api,mailpit,postgres-meta,supavisor`.
- Read the matching guide in `node_modules/next/dist/docs/` before writing Next.js code, as `AGENTS.md` asks.
- The badge artwork and screens to match are in `../achievements-run/design/`.

## Stacking the PRs

Each PR's base is the branch before it, so its diff shows only its own work:

```sh
git switch -c achievements/02-round-access achievements/01-plan
git push -u origin achievements/02-round-access
gh pr create --draft --base achievements/01-plan --head achievements/02-round-access
```

**To change an earlier PR:** commit the fix on its branch, then rebase the branches above it from the top of the stack with `git rebase --update-refs`. Rerun the checks on every PR whose code changed, and push the changed branches with `--force-with-lease`.

**To merge:** squash from the bottom, one at a time. After each merge, the next PR must be moved onto `main`:

```sh
git fetch origin
git switch achievements/21-close-old-saves
git rebase --update-refs --onto origin/main <old tip of the merged branch>
gh pr edit <next PR> --base main
```

Then push the remaining branches. Keep a merged branch until the PR above it points at `main`.

## Screenshots

Every PR that changes or could break a screen has screenshots. A PR with nothing to see gets the table or diagram listed above instead, and says **No visible change**.

- Take them from the local app with the test players, never from a design file. PR 1 is the exception, because it has no code.
- Show phone (375 × 812) and desktop (1440 × 900). Add dark mode for new screens. Show before and after when a screen changes.
- Crop to the part that changed, and hide development tools.
- Look at every image before using it. Check for the right state, no loading placeholders, and no private details.
- Commit them to `pr-assets/achievements` under `NN/`, and link them by commit, so they keep working after later changes: `https://raw.githubusercontent.com/carldegs/saltong-hub-web/<commit>/NN/name.png`.
- After saving the description, open the PR and confirm that every image loads.
- Retake them when a later fix changes what they show.

## PR description

Titles follow the repo's commit format, such as `feat(achievements): add badge artwork`.

```md
<One or two sentences: what this adds, and what players will notice.>

**Stack:** 5 of 21 · before: #<n> · next: #<n>

## What changed

- <Three to five bullets>

## Screenshots

| Phone                             | Desktop                           |
| --------------------------------- | --------------------------------- |
| <img src="…" width="240" alt="…"> | <img src="…" width="640" alt="…"> |

## Where to look first

<The one or two files that matter most, and why.>

## Choices I made

<Anything the plan didn't settle. Leave out if none.>

## Before merging

<Migration or switch steps. Leave out if none.>

## Testing

<What was run and what it showed, including anything not checked.>
```

Fill in the **next** link once the following PR exists.

## Launch

These steps change the live site, so they stay with the owner. Merging into `main` also applies the migrations to the live database, so check each one under **Database → Migrations** in Supabase afterwards. Vercel deploys separately, and allows 100 deployments a day on the free plan.

1. Merge PR 2. Check that leaderboards still load.
2. Merge PRs 3–20 in order. Players see no change.
3. Turn on `ACHIEVEMENTS_SAVES_ENABLED`. Finish one round of each game and check that it saves. From here, a win also awards every badge the player's older rounds in that game prove.
4. Wait a week, so that open tabs pick up the new version. Then merge PR 21.
5. Try the screens on a few players: set `ACHIEVEMENTS_UI_ENABLED` to their account IDs, separated by commas, and redeploy.
6. Show them to everyone by setting it to `true` and redeploying.
7. Check that the privacy policy covers public profiles, then do the same with `PUBLIC_PROFILES_ENABLED` whenever you're ready.

If something goes wrong in steps 3, 5, 6, or 7, turn that switch back off. PR 21 removes the saves switch along with the old save code, so after it is live, fix forward instead.
