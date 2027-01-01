# Contributing

Bug reports, ideas and pull requests are welcome.

## Report a bug or suggest an idea

[Open an issue](https://github.com/arnasbertulis/songly/issues/new/choose). For security problems, follow the [security policy](SECURITY.md) instead.

## Change the code

For anything bigger than a small fix, open an issue first so we can agree on the direction.

1. Fork the repository and create a branch.
2. Run `npm install`, then `npm run dev`.
3. Make the change and add a test for it.
4. Run the checks:

   ```sh
   npm run format
   npm run lint
   npm run typecheck
   npm test
   npm run test:e2e
   ```

   The browser tests need `npx playwright install chromium firefox` once.

5. Open a pull request. Use a title such as `fix: keep the score after a refresh`, starting with `feat`, `fix`, `docs`, `test`, `build` or `chore`.

Texts live in `src/text`, in English and Lithuanian. If you can only write one of them, say so in the pull request.

## Add a Lithuanian song

Edit `scripts/catalogue/lithuanian.txt`, then run `npm run songs:lithuanian`.
