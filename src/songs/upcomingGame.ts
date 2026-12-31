export type UpcomingGame<Request, Game> = {
  prepare: (request: Request) => Promise<Game>
  take: (request: Request) => Promise<Game>
}

export function createUpcomingGame<Request, Game>(
  load: (request: Request) => Promise<Game>,
): UpcomingGame<Request, Game> {
  let upcoming: { key: string; game: Promise<Game> } | undefined

  function prepare(request: Request): Promise<Game> {
    const key = JSON.stringify(request)

    if (upcoming?.key === key) {
      return upcoming.game
    }

    const game = load(request)
    upcoming = { key, game }
    game.catch(() => {
      if (upcoming?.game === game) {
        upcoming = undefined
      }
    })
    return game
  }

  function take(request: Request): Promise<Game> {
    const game = prepare(request)
    upcoming = undefined
    return game
  }

  return { prepare, take }
}
