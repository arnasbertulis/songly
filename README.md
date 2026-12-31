# Songly

Guess the song from a snippet as short as 0.1 seconds. The less you need to hear, the more points you get.

- Five songs per game, from easy to impossible
- Global hits or Lithuanian music
- Endless games in the difficulties you choose
- Only your favourite artists, or everyone except the ones you leave out
- Sudden death, where one skip ends the game

Songly is a non-commercial project. Song previews are provided by Apple Music.

## Development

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
