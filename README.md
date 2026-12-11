# Countdown

A web version of the TV game **Countdown**: letters rounds (and numbers rounds later), two named teams, and a 30-second clock.

When a letters round starts, the app finds the longest valid words from a local dictionary and, when quota allows, [Gemini](https://ai.google.dev/). After the clock hits zero you can show the two longest answers, then award points (word length, or **18** for a 9-letter word). A draw gives both teams the same score. Typed team words are checked against the same dictionary.

## Requirements

- Node.js and **npm**
- A **Gemini API key** from [Google AI Studio](https://aistudio.google.com/)

Copy `.env.example` to `.env` and set both variables to the same key (Nuxt reads `NUXT_GEMINI_API_KEY` into server-only config):

```bash
cp .env.example .env
```

```
GEMINI_API_KEY=your-key-here
NUXT_GEMINI_API_KEY=your-key-here
```

The key is never sent to the browser. Do not commit `.env`.

## Run with npm

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), name two teams, then start a letters round.

## Production

```bash
npm run build
npm run preview
```
