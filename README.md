<p align="center"><img src="docs/cards.png" alt="Three cards with sample numbers. Professional robot agents present impressions, followers, engagement and posts" width="100%"></p>

<h1 align="center">Creator Recap</h1>

<p align="center"><b>Meet the agents behind your LinkedIn year.</b><br>Each number gets its own AI agent, in one image to share. Drop in the file LinkedIn gives you, or type your numbers. Free, no account, and nothing leaves your browser.</p>

<p align="center">
  <a href="https://github.com/qorvexconsulting1/creator-recap/actions/workflows/test.yml"><img src="https://github.com/qorvexconsulting1/creator-recap/actions/workflows/test.yml/badge.svg" alt="Test status"></a>
  <img src="https://img.shields.io/badge/runs-in_your_browser-23633b" alt="Runs in your browser">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-c8401f" alt="MIT licence"></a>
</p>

<p align="center"><a href="https://qorvexconsulting1.github.io/creator-recap/"><b>Make my recap</b></a></p>

<p align="center"><img src="docs/demo.gif" alt="A made-up LinkedIn file is loaded, a highlight is picked and the card changes colour" width="100%"><br><sub>Made-up name and numbers.</sub></p>

## How to use it

1. **Get your file.** On LinkedIn, open Post impressions under Analytics, set the dates to the whole year and press Export.
2. **Drop it on the page.** Pick the highlight and the colour you like.
3. **Download the image** and post it.

No file? Type your numbers instead.

The agents are pictures that present your numbers. No AI model runs, so there is no key to add and nothing to pay.

**Not a numbers person?** Switch to "What I built" and the agents present your projects instead.

## What it reads

| LinkedIn file | What you get |
|---|---|
| **Analytics export** (.xlsx) | Impressions, people reached, engagements, new followers, best month, best day and top post |
| **Data archive** (.zip) | New connections, posts, favourite day to post and longest posting run |

LinkedIn sends the connections part of the archive within minutes. The larger archive, with your posts, can take a day.

The **Compare posts** page takes a CSV of your posts and shows which got the best response, the words you return to and a brief for the next one.

## Your data

- The page can't send your data anywhere. A [security rule](PRIVACY.md) in it blocks requests.
- Messages in your archive are never opened.
- No account, tracking or cookies.

## Good to know

- LinkedIn doesn't offer most people a way to connect this data directly, so the tool reads the files it lets you download.
- The analytics export lists 50 top posts at most, so it may not give your post count. Type it in, or add the larger archive.
- It expects LinkedIn's files in English. If yours isn't read, [tell us](https://github.com/qorvexconsulting1/creator-recap/issues/new/choose) without attaching the file.

## Help build it

New card colours, languages and fixes are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md). Found a security problem? See [SECURITY.md](SECURITY.md).

[MIT licence](LICENSE), by Qorvex Consulting. An independent project, not affiliated with or endorsed by LinkedIn, which is a trademark of its owner.
