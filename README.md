# Khayal

*Apna khayal rakhna*: take care of yourself.

Khayal is a small, kind health tracker for someone who would never use a health tracker. It takes under a minute a day, needs almost no typing, and never counts a calorie. It was built for an Indian vegetarian kitchen and a phone Home Screen.

- **Today:** a ring for each goal, with cards below to log protein, movement, water and sleep
- **Eat:** "What’s cooking?" is one thali that fills as she taps foods, or repeats a saved or recent meal in one tap
- **Move:** pick an activity, then drag a clock to log how long, or follow a guided Pilates, stretch or strength session with animated drawings. The Pilates machine has four levels
- **Progress:** a week or a month at a time, with a marigold for every day she checks in, a small chart for each habit, weight over time and one plain sentence about how it went

Missing a day never resets anything.

## Run it

Needs Node 22 or newer.

```sh
npm install
npm run dev
```

With no other setup, everything is saved in that browser only.

## Put it on someone's phone

**1. Supabase, for sign-in and backup**

1. Create a project at [supabase.com](https://supabase.com) and run [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor.
2. In Authentication, add one user with an email and password. Then turn off new sign-ups.
3. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key. The key is meant to be public. Row level security is what keeps each person's data private.

**2. Vercel, for hosting**

Import the repo at [vercel.com/new](https://vercel.com/new), add the same environment variables, and deploy. If you link Supabase through Vercel's integration, its two values are filled in for you.

**3. Make it theirs**

Set `VITE_WELCOME_NAME` and `VITE_WELCOME_FROM` in `.env.local` and on Vercel, and the first screen says "Welcome Asha, with love from Ravi". Git ignores `.env.local`, so the names stay out of the repo. To greet them another way on that first screen only, such as "Welcome Mama", set `VITE_WELCOME_GREETING` too. After the welcome come a few questions about food, goals and movement, one to a screen.

**4. Their iPhone**

Open the site in Safari, tap Share, then Add to Home Screen. Open it from the new icon and sign in there once. The welcome shows once on each device. To see it again, add `?welcome` to the address.

## Change things

| To change | Edit |
| --- | --- |
| The app's name | `app.config.ts` |
| Colours and type | `src/index.css` |
| Foods and portions | `src/data/foods.ts` |
| Meal ideas | `src/data/meals.ts` |
| Exercise sessions | `src/data/sessions.ts` |
| Exercise drawings | `src/components/Figure.tsx` |
| App icon | `scripts/make-icons.mjs` |

[`docs/design.md`](docs/design.md) explains the interactions and where they came from.

## Test it

```sh
npm test                          # dates, goals, plan and saved data
npx playwright install chromium   # first time only
npm run test:e2e                  # touch, keyboard, reduced motion, phone and desktop
```

## About the numbers

There is no calorie counting anywhere. One tap is one portion, about 7 g of protein. India's recommended intake for a 55 kg woman is [about 46 g a day](https://www.nin.res.in/rdabook/brief_note.pdf) (ICMR-NIN 2020). Four portions plus the protein in everyday roti and rice comes close. Portions are rounded, and goals can be changed from the target icon on Today.

Khayal is for everyday habits. It isn't medical advice.

## Licence

[MIT](LICENSE)
