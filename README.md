# GitFind

A small web app to look up any GitHub user: their profile, contribution graph, and top repositories. Built with plain HTML, CSS, and JavaScript.

**[Live demo](https://gitfind-liard.vercel.app/)**

![A GitHub profile shown in GitFind](docs/gambar/profile.webp)

## Features

- **Flexible search:** type `Devjack404`, `@Devjack404`, or paste a `github.com/Devjack404` link.
- **Profile:** avatar, bio, followers, following, repositories, location, and join date.
- **Contribution graph:** every day of the last year. Hover over a square to see its date and count.
- **GitHub stats card:** stars, commits, pull requests, issues, and rank.
- **Top repositories:** up to six repositories with the most stars, not counting forks.
- **Clear errors:** a missing user, a lost connection, and a used-up API limit each get their own message.
- **Responsive:** works on phones and desktops.

### Top repositories
Pick **Top Repository** from the menu in the profile card.

![The six most starred repositories of a user](docs/gambar/top-repository.webp)

### Error messages
When the GitHub API limit is used up, GitFind tells you when to try again.

![Message saying the GitHub API limit is reached and when to try again](docs/gambar/limit.webp)

### On a phone

| Profile | Top repositories |
|:---:|:---:|
| <img src="docs/gambar/mobile.webp" width="320" alt="Profile page on a phone"> | <img src="docs/gambar/mobile-repository.webp" width="320" alt="Top repositories on a phone"> |

## Run locally

There is nothing to install or build.

```bash
git clone https://github.com/Devjack404/GitFind.git
cd GitFind
```

Then open `index.html` in your browser. You need an internet connection to load the data.

## Data sources

| Source | Used for |
|---|---|
| [GitHub REST API](https://docs.github.com/en/rest) `/users/{username}` | Profile |
| GitHub REST API `/search/repositories` | Top repositories |
| [GitHub Contributions API](https://github.com/grubersjoe/github-contributions-api) | Contribution graph |
| [GitHub Readme Stats](https://github.com/anuraghazra/github-readme-stats) | Stats card |

No API key is needed, and only public data is shown.

**About the limit:** without a key, GitHub allows 60 profile requests per hour for each IP address. GitFind keeps results in the browser tab for 10 minutes, so searching for the same user again does not use another request. The contribution graph and stats card come from community services. If one of them is down, the rest of the profile still works.

## Project structure

```
index.html     page structure
styles.css     styling
script.js      search, API requests, and rendering
favicon.svg    tab icon
docs/gambar/   screenshots for this README
```

## Report bugs

Found a bug? [Open an issue](https://github.com/Devjack404/GitFind/issues/new).

## License

This project is open source and free to use.
