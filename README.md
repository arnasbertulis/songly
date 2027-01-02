# Songly

Hear a split second of a song and guess what it is. The less you need to hear, the more points you get.

<p align="center">
  <a href="https://songly.arnasbertulis.com">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/trailer-still.svg" />
      <img src="docs/trailer.svg" width="100%" alt="You get the first bar of a song. Hearing more costs points. Guess the song, and the rest of it plays." />
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://songly.arnasbertulis.com">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/play-still.svg" />
      <img src="docs/play.svg" height="64" alt="Play Songly" />
    </picture>
  </a>
</p>

## How to play

1. **Press Play.** You hear the first 0.1 seconds.
2. **Know it? Type your guess.** If not, unlock more of the song. Every extra second lowers what it is worth.
3. **Get through five songs**, from easy to impossible. A wrong guess costs 500 points.

## Choose your game

- **Music:** global hits or Lithuanian songs
- **Length:** five songs, or endless in the difficulties you choose
- **Artists:** everyone, only your favourites, or all except the ones you leave out
- **Sudden death:** give up on one song and the game is over
- **Look:** dark or light, in English or Lithuanian

If you reload the page, your game continues where you left off.

Songly is a non-commercial project. Song previews are provided by Apple Music.

## Development

[![CI](https://github.com/arnasbertulis/songly/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/arnasbertulis/songly/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-f8e287)](LICENSE)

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

## README images

The animation and the Play button are drawn by `scripts/readme`. Run `npm run readme:images` after changing them.
