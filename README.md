# Trimly

**Find the npm dependencies your project can live without, with the line of code that proves it.**

**Live demo:** https://trimly-5gwt.onrender.com

Paste a public GitHub link and get a report. The interface is in Turkish. The demo runs on free hosting, so the first visit can take about a minute.

![Trimly report for sindresorhus/np: 35 direct dependencies bring in more than 237 packages](public/preview.jpg)

*Report for `sindresorhus/np`: 35 direct dependencies, 237+ installed packages, 12.7+ MB.*

## Why it exists

Dependencies are easy to add and rarely removed, even after Node.js gains the same feature. Trimly shows what each package costs, where it is used, and whether Node.js can already do the job.

It replaces my earlier project, **[Overengineering Detector](https://github.com/aeroplein/Overengineering-Detector)** (legacy version). That one scored a tech stack that you selected by hand, so the result was only as honest as the form. Trimly reads the repository instead.

## Features

- **A verdict for each dependency:** removable, review or required, with the reason
- **Code evidence:** the file, the line and the code around it
- **Replacement code:** a before and after example when Node.js has the same feature
- **Install cost:** package count and size for each dependency, including indirect ones
- **Where to look first:** up to four findings, such as a heavy package that is used once
- **Folder links:** analyze a subfolder with `.../tree/branch/folder`
- **Guided start:** sample repositories and a six-step tour

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Node.js 22, Express 5 |
| Code analysis | `@babel/parser` for JavaScript, TypeScript and JSX |
| Archives and versions | `tar`, `semver` |
| Frontend | HTML, CSS and JavaScript, no framework |
| Data | GitHub archives and the npm registry, no database |
| Tests | Node.js test runner |
| Hosting | Render |

The project follows its own advice: it has four runtime dependencies.

## Engineering highlights

- **Evidence, not scores.** Imports are found by parsing the code, not by searching text. Each finding points to the exact line.
- **Repository code never runs.** The archive is read in memory and parsed. Nothing is written to disk, and `npm install` is never called.
- **Fixed rules, no AI.** The same code always gets the same verdict, and the rules are listed below.
- **Careful by design.** A package is "removable" only if every use matches a known replacement and the Node.js version declared by the project supports it. If none is declared, the report names the version you need. If an unreadable file might use the package, it is not called removable.
- **Install size without installing.** The dependency tree is built from npm registry data. Shared packages are counted once in the total, and circular dependencies are handled.
- **Protected against heavy use.** Requests, parallel analyses, download size, file count and time are all limited. The analysis runs in a separate thread, so a hostile repository cannot freeze the site for other visitors.

| Limit | Value |
|---|---|
| Analyses per visitor | 10 per minute |
| Analyses in total | 60 per minute, 2 at the same time |
| Archive size | 20 MB compressed, 100 MB unpacked |
| Files read | 2,000 per repository, up to 1 MB each and 30 MB in total |
| Download time | 30 seconds |
| Analysis | 30 seconds and 256 MB of memory |
| Packages measured | 800 per report |

## Decision rules

The first rule that matches decides the verdict.

| # | Verdict | Condition |
|---|---|---|
| 1 | **Review** | The package is never imported and is not mentioned in `scripts` |
| 2 | **Removable** | A built-in Node.js feature covers every use |
| 3 | **Review** | A similar feature exists but behaves differently |
| 4 | **Review** | Only one named item is imported, and it is used in one place |
| 5 | **Required** | Everything else |

**Rule 2 covers:** `uuid` (v4), `node-fetch`, `mkdirp`, `rimraf`, `isarray`, `object-assign`, `has`, `hasown`, `strip-ansi`, `abort-controller`

**Rule 3 covers:** `axios`, `request`, `dotenv`, `nodemon`, `chalk`, `glob`, `moment`, `lodash.isequal`, `left-pad`, `body-parser`

## Architecture

```mermaid
flowchart LR
    UI["Browser"] -->|GitHub link| API["Express API<br/>request limits"]
    API --> F["Fetch<br/>archive in memory"]
    F --> P["Parse<br/>find imports"]
    P --> R["Rules<br/>verdict and evidence"]
    R --> M["Measure<br/>packages and size"]
    M --> REP["Report"]
    GH[("GitHub")] --> F
    NPM[("npm registry")] --> M
```

Scope, use cases and more diagrams are in the [requirements document](docs/REQUIREMENTS.md) (in Turkish).

## Getting started

You need Node.js 22 or later.

```bash
git clone https://github.com/aeroplein/trimly.git
cd trimly
npm install
npm start
```

Open http://localhost:3002. Set `PORT` to use a different port.

## Tests

```bash
npm test
```

51 tests cover link checks, archive limits, import scanning, decision rules, size measurement and the API. They also run in every Render build, so a failing test stops the release.

## Deployment

`render.yaml` defines a free web service on Render. Choose **New > Blueprint** in Render and select this repository.

- **Automatic releases** need a GitHub connection in the Render account. Without it, use **Manual Deploy**, and **Manual Sync** for blueprint changes.
- **`TRUST_PROXY`** is the number of proxies in front of the app (3 on Render). Do not set it locally.
- **Free services sleep** when idle, which is why the first visit is slow.

## Known limits

- It reads public repositories only, and only `dependencies` in the root `package.json` or in the linked folder. `devDependencies` are counted but not analyzed.
- Monorepos that use `workspaces` are not supported.
- `.vue`, `.svelte` and `.astro` files, files with syntax errors and files over 1 MB are not analyzed. The report lists them.
- A package that is named only in a configuration file can appear as unused. Check before you remove it.
- The `node-fetch` rule relies partly on a text check. Review code that uses the response as a stream by hand.
- Package count and size are estimates. Lockfiles and peer dependencies are not included, and `+` means that some data is missing.
- It does not judge architecture. For a deeper search for unused code, see [knip](https://knip.dev).
