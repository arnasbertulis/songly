# Songly

[![CI](https://github.com/arnasbertulis/songly/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/arnasbertulis/songly/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-a9e2bb)](LICENSE)

Guess the song from a snippet as short as 0.1 seconds. The less you need to hear, the more points you get.

**[Play now at songly.arnasbertulis.com](https://songly.arnasbertulis.com)**

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/game-light.png" />
  <img src="docs/game-dark.png" alt="A game in progress: 4.1 seconds of the song are unlocked, and a correct guess is worth 5,442 points" />
</picture>

## Features

- Five songs per game, from easy to impossible
- Global hits or Lithuanian music
- Endless games in the difficulties you choose
- Only your favourite artists, or everyone except the ones you leave out
- Sudden death, where one skip ends the game
- English and Lithuanian, in a dark or light theme

Songly is a non-commercial project. Song previews are provided by Apple Music.

## Development

Songly is built with React, TypeScript, Tailwind CSS and Vite. Use the Node.js version in [`.nvmrc`](.nvmrc).

```sh
npm install
npm run dev
```

| Command             | Purpose                      |
| ------------------- | ---------------------------- |
| `npm test`          | Run the tests                |
| `npm run test:e2e`  | Play full games in a browser |
| `npm run lint`      | Find code problems           |
| `npm run typecheck` | Check the types              |
| `npm run format`    | Format the code              |
| `npm run build`     | Build the site into `dist`   |

## Deployment

Every merge to `main` that passes its checks goes live at [songly.arnasbertulis.com](https://songly.arnasbertulis.com). GitHub Actions builds a Docker image, and `deploy/deploy.sh` starts it on the server. If the new version does not start, the previous one comes back.

## Songs

The song lists live in `src/songs`. They store titles, artists and Apple IDs, but no audio.

- Lithuanian songs come from `scripts/catalogue/lithuanian.txt`. Edit it, then run `npm run songs:lithuanian`.
- Global songs come from streaming charts. Run `npm run songs:global` to refresh them, which takes a few hours.
