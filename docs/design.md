# Design notes

## Interactions

These patterns were studied in [Open UI](https://github.com/21ar/open-ui) and rebuilt here from scratch. No media or code was copied.

### Opening a card

Reference: [Trackables Card Morph to Screen, Shots 2068](https://github.com/21ar/open-ui/blob/HEAD/guides/shots/2068/DESIGN.md)

| | Seen in the recording | In Khayal |
| --- | --- | --- |
| Trigger | Tap a card | The same, or press Enter or Space. It opens as a pop-up over a blurred Today, not a full screen. |
| Anchor | The heart or ring stays recognisable while its container grows | The ring, track, glass or moon is one shared element (`layoutId`) |
| Settle | The container grows in about 0.3 s, then charts fade in. Closing is quicker. | A 0.3 s spring with slight bounce. Details fade in from 0.2 s and leave in 0.08 s. |

Code: `src/components/Detail.tsx` and `Card` in `src/screens/Today.tsx`.

### Filling the glass

Reference: [Waterllama Add Water Slider, Shots 0171](https://github.com/21ar/open-ui/blob/HEAD/guides/shots/0171/DESIGN.md)

| | Seen in the recording | In Khayal |
| --- | --- | --- |
| Trigger | Tap the small glass, then drag up or down | The same. A tap on the big glass adds one. |
| Anchor | The glass outline, number and button hold still. Only the water moves. | The same |
| Settle | Water tracks the finger, then the glass shrinks back and the total fills | Water tracks the finger, rounds to a whole glass and settles on release. The glass then shrinks back into its card at the new level. |

Khayal sets the day's total in glasses, not one drink in millilitres, so there is no separate confirm step. An interrupted drag restores the old amount.

Code: `WaterDetail` in `src/screens/details.tsx` and `WaterGlass` in `src/components/Heroes.tsx`.

### Setting a time on the clock

References: [Amie Custom Time Circular Slider, Shots 0025](https://github.com/21ar/open-ui/blob/HEAD/guides/shots/0025/DESIGN.md), and the sleep schedule in Apple's Health app for the handle that travels around the ring.

| | Seen in the recording | In Khayal |
| --- | --- | --- |
| Trigger | Tap Custom, then drag the dial | Tap an activity, or open Sleep, then drag the handle |
| Anchor | The number in the middle and the Save button hold still | The same |
| Settle | The number moves in whole steps, and Save confirms | The arc follows the finger, the number moves in steps, and letting go settles on one. Nothing is logged until she saves. |

The handle stops at both ends instead of jumping from full to empty at 12 o'clock.

Code: `src/components/Dial.tsx`.

### Filling the plate

The Eat page is built from four parts: a meal switch, one thali, one bar that changes the food touched last, and shelves of foods. Tapping a food drops it on the plate, and the rest shift to make room. The bar stays in reach while the shelves scroll. Only the protein shelf counts toward the day's goal.

Borrowed from [Lifesum's Same as Yesterday](https://help.lifesum.com/en/article/find-your-recently-tracked-meals-with-same-as-yesterday-ios-1so21mw/): people eat the same things often, so an empty plate offers the last one.

To add a food, edit `src/data/foods.ts`. Nothing else needs to change.

Code: `src/screens/Eat.tsx` and `src/components/Thali.tsx`.

### Other ways in

- **Keyboard:** arrow keys, Home and End move the water and the clock. Escape closes. Focus returns to the card.
- **Buttons:** everything a drag can do, a labelled button can do.
- **Reduced motion:** cards fade in place, water stops waving and exercise drawings hold still.
- **Back swipe:** closes the open card instead of leaving the app.

## Other apps worth borrowing from

These are ideas taken from Open UI's written guides.

- [Gentler Streak](https://github.com/21ar/open-ui/blob/HEAD/guides/apps/gentler-streak-20654782/DESIGN.md): a recap built from activity dots. The garland and the Progress calendar follow this idea.
- [How We Feel](https://github.com/21ar/open-ui/blob/HEAD/guides/apps/how-we-feel-770f4fc5/DESIGN.md): a check-in made of large, calm colour shapes.
- [Not Boring Habits](https://github.com/21ar/open-ui/blob/HEAD/guides/apps/not-boring-habits-e22db8d3/DESIGN.md): press and hold to finish, with a big reward. A possible next step for finishing a session.

## Today, on one screen

Four rings show the day's goals, in the same colours as the four cards below them. The movement ring covers the past seven days, because that goal is weekly. The page is sized to the screen, so nothing scrolls: the rings take whatever space the rest leaves.

Code: `src/components/GoalRings.tsx`.

## Look

Cream ground, with one flat colour per habit: marigold for protein, deep green for movement, peacock for water and brinjal for sleep. Marigolds carry progress everywhere. Type is Baloo 2 and Mukta, both from the Indian foundry Ek Type.

## Tone

The app notices what went up and stays quiet about what went down. The week is always the last seven days, so nothing drops to zero on a Monday.
