# Contributing

Bug reports, ideas, code, wording and translations all help.

1. For a bug or an idea, open an issue. For a larger change, open one before you write code.
2. Fork the repository, make a branch, and open a pull request against `main`.
3. Tests run on every pull request.

## Run it

There is nothing to install or build. You need Python 3 for a local server and Node 22 for the tests.

```
npm start      # then open http://localhost:8000
npm test
```

| File | What it does |
|---|---|
| `src/parse.js` | Reads LinkedIn's files |
| `src/recap.js` | Turns them into one year's numbers and highlights |
| `src/card.js` | Draws the card. Add a colour in `STYLES` |
| `src/agents.js` | Names the agents and loads their pictures from `agents/` |
| `src/cartoons.js` | Draws the cartoon agents |
| `src/app.js` | The recap page |
| `src/posts.js`, `src/posts-page.js` | The post comparison page |

## What we ask

- **Never attach a real LinkedIn file**, or paste names or numbers from one. Use made-up ones.
- **Nothing leaves the browser.** Changes that send data somewhere won't be accepted.
- **Say only what the numbers show.** No scores or guesses about people.
- Add a test when the behaviour changes.

By sending a change you agree that it is shared under the [MIT licence](LICENSE). Please be kind and patient with each other.
