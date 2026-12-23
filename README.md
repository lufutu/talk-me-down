# Talk Me Down

![Gary screams at the yoke of a pink plane while the pilot sleeps next to him](public/share.jpg)

You are air traffic control. The pilot is out cold, a tourist is holding the
yoke, and all you have is your voice.

The tourist is called Gary. He sells carpets, he is scared, and he does exactly
what you say, word for word. You have 3 minutes of fuel to get him down on the
runway.

You are the old control tower with the moustache in the corner. He comes up when
you talk, his mouth moves with your microphone, and he is as scared as Gary is.

Play it at https://talkmedown.lufutu.com

## Run it

1. Install and start. Convex runs on your own machine, you don't need an account.

   ```bash
   npm install
   npm run dev
   ```

2. Get a free key from https://www.assemblyai.com/dashboard/signup, copy it, then
   run this in a second terminal while the app is running. It reads the key from
   your clipboard (macOS), so the key never shows up in your shell history.

   ```bash
   pbpaste | npx convex env set ASSEMBLYAI_API_KEY
   ```

3. Open http://localhost:5173, press **Answer Gary** and allow the
   microphone. Without a key or a microphone you can press **Type**, and then
   write your orders or click the buttons.

Use headphones if you can. With speakers the microphone can hear Gary, so the
game skips the words he is saying at that moment, but one can still get through.

## How to land

You can't see the runway from where you sit, so you fly by the radar on the
right. Keep the plane on the dotted line, and keep the green dot next to the
white mark, which is the height you want. Near the end, say "wheels down" and
"slow down".

If you fly past the airport, there is a mountain behind it. The radar shows it
and Gary will tell you, and you have about 30 seconds to get down on the rest of
the runway or to turn around.

Two small yellow arrows on the radar show which way to go. If you say nothing for
a few seconds, the game shows an order you can try, or the right button starts to
move. The question mark on the first screen shows all this in 4 pictures.

## What Gary understands

- "turn left", "hard right", "pull up", "push down", "speed up", "slow down",
  "level off", "straighten out", "stop". You can add "gently" or "a little". He
  keeps doing it until you say something else.
- "wheels down" before you land.
- "you're doing great" makes him less scared, but say something else next time.
  "Calm down" does not help.

He takes words literally, so "pull the yoke" and "let go" do what they say. When
his panic is high he does too much of everything, and at the top he covers his
eyes for a few seconds.

You can also just talk. Ask for his name, tell him a joke, offer him pizza or
insult him, and Gary answers what you said. He knows about 50 topics, a new one
gives you a few points, and when he has no idea what you mean he tells you that.

## Things in the way

You are not alone up there. On every flight you meet a few of these, and it is
another mix every time: another plane, a big flock of geese, a tall rock, a hot
air balloon, an advert on a blimp and a whale that jumps. When you are about to
hit one, a small picture from the nose of the plane shows it, with the seconds
you have left and an arrow. You can give the order yourself, or say "dodge" and
Gary picks a way, and most of the time it is the right one. Some hits only shake
the plane, others end the flight.

You also have to stay at a good height. If you fly low for too long, a shark or a
giant octopus comes after you, and if you fly high for too long, it is a
spaceship or a very grumpy cloud. You can see them in the window behind Gary and
at the bottom of the radar. They give up when you go back to a normal height.

## Endings

A flight can end in 56 ways, with a scene for each kind of place. Which one you
get depends on what happened on the way, like the goose, the cow, your slaps or
the weather. The game picks one you haven't seen first, so the same landing
hardly ever ends the same way twice in a row. The yellow button on the first screen shows
the ones you found, with a hint for the others.

## Slap the pilot

Say "slap the pilot" and Gary slaps him. The pilot wakes up and flies for a few
seconds, and he is good at it, but then he falls asleep again or faints. Every
time he stays awake for less long, and he never helps with the landing itself.
If Gary slaps him while he is awake, or while Gary holds the yoke in his hands,
the pilot is out cold.

## Repairs

Things break on the way, and only you can read the repair manual, so you have to
tell Gary what to do before the time is up:

- **Wires.** Find the right wire with the rule, then say "cut the red wire".
- **Buttons.** The buttons have pictures and no names. The manual says "the one
  wolves sing to", you say "press the moon".
- **Engine.** Say "hit it" when the needle is in the green, 2 times. The needle
  stops while Gary works out what you said.

## Trouble on board

Things happen at any time, from the start until just before the runway, and Gary asks you what to do: a goose gets
in, his mom calls, there is a red button that says "do not touch", a UFO flies
next to you, a baby cries, a blue man comes out of a lamp, a cow stands on the
runway. You get 2 or 3 choices, and you have about 10 seconds to say one of them.
Nobody knows how a choice ends, because the game rolls it every time. If you say
nothing, Gary decides alone and you get no points.

## Luck

- When you take off, the game rolls the weather and one more thing about this
  flight, for example Gary had six coffees, or he has the hiccups until you say
  "boo".
- A clover turns the next bad ending into a good one. You start with 1.
- Stars, clovers, fuel and presents come up on the radar while you fly, somewhere
  next to the dotted line, so you can leave the line to catch them. Small storms
  come up too, and they shake the plane.
- Now and then Gary mixes up left and right.

## Weather

The weather is random and changes a few times in one flight, and often 2 kinds
come together, like snow and a rainbow. A storm knocks the radar out for a
moment, in the fog the radar only updates every 2 seconds, the wind pushes the
plane to one side, snow makes the plane slow to react, and at night Gary is more
scared. Sometimes it rains fish. Under a rainbow all points count double.

## Points

You get points for staying on the line, for good decisions, repairs, things you
catch, flying close to a storm, and for the landing. Every 2 good things in a row
make the combo go up, to 5 times the points at most, and one bad ending puts it
back to 1. The same kind sentence only works well once, then Gary has heard it
before.

## Passport

Every flight puts a stamp in your passport, with the ending, the grade, the
points and the date. It keeps the last 60 stamps, and you can tap one to see how
that flight went. The passport also
has your records, the 56 endings with hints for the ones you have not seen, and
the 23 stickers you can collect. You can drag the stickers onto any page, turn
them, make them bigger or peel them off again, and there are 2 empty pages just
for that. When you fly with friends, everybody on board gets the stamp and the
stickers.

The passport is saved in your browser, there is no account, so another phone has
its own passport.

## Bring friends

Press **Bring friends** on the first screen and send the link, or let them scan
the code. They open it on their phones and they don't need an account. Each
friend picks a name, a skin color, hair, a hat, something for the face and
clothes, and then they sit down behind Gary. There are 4 seats, the camera goes
up so that you can see all of them, and everybody sees the others come in.

While you wait you can write to each other, talk by voice, and make your
character wave, dance, jump, spin, laugh or faint. When you press one of these as
the player, everybody does it. Your friends see you as the tower, with what you
write over his head. You still fly with your voice, and each friend
gets a job:

- **Engineer** lets the steam out of the engine. When something breaks, the
  repair manual is on this phone too.
- **Cabin crew** brings the passengers what they want.
- **Navigator** gets the bugs off the radar.
- **Gary's friend** says nice things to Gary.

Every job has a bar that runs down. When all bars are high the crew works
together, so Gary calms down, the wind pushes less and you get points. When a bar
is nearly empty you feel it, for example the radar starts to flicker.

But every phone also has a **Mischief** button. A friend picks 1 of 14 things and
1 of 9 places, like bees on the wing or soap on the steering wheel, so there are
126 ways to ruin your flight, and a few of them help by accident. Everybody sees
what happened, but not who did it. The name comes out after the landing, and the
end of the flight is about what was thrown the most and where. If nobody throws
anything, there is another ending for that.

Everybody sees the same landing and the same result card. The friends climb out
and stand next to Gary, on the runway, on the roof of a plane in the sea or on
the mountain, and there you can still dance, chat and look up who the saboteur
was.

When Gary asks something and you don't answer, he does what most friends voted
for. The game works the same without friends. To try it alone, open the link in a
second tab.

## Kinds of flights

| Flight            | What is different                                       |
| ----------------- | ------------------------------------------------------- |
| Just land it      | A normal flight, one thing breaks                       |
| Everything breaks | One repair after the other                              |
| Opposite day      | Gary's left is your right, and his up is your down      |
| Helium leak       | The plane wants to float, and Gary's voice is very high |
| Worst day ever    | More trouble, and 2 or 3 kinds of weather at once       |

## Put it online

The backend is on Convex and the page is on Cloudflare. The key goes into the
online backend one time, from your clipboard:

```bash
pbpaste | npx convex env set ASSEMBLYAI_API_KEY --prod
```

After that, `npm run deploy` sends both. Change the address in `wrangler.jsonc`
and in `index.html` if you use your own domain.

## How it works

- `convex/voice.ts` trades the key for a 30 second token, so the key never
  reaches the browser. A session ends after 200 seconds, with 100 sessions a day
  for everyone together (`convex/limits.ts`).
- `src/voice/listen.ts` streams the microphone to AssemblyAI, and
  `src/voice/commands.ts` finds the orders while you are still talking. There is
  no AI model in this step, and Gary's lines are written by hand.
- `public/gary/` is the voice of Gary and the pilot. AssemblyAI read every line once, and the game
  plays the files, so the voices cost nothing during a flight. The mouths follow
  the sound. After you change a line in `src/game/lines.ts`, run `npm run gary`
  while the app is running to record it. `src/game/chatter.ts` finds out what a
  sentence without an order is about, with lists of words, so an answer to a
  joke is instant and free too.
- `src/voice/echo.ts` drops Gary's own words from the transcript.
- `src/voice/ear.ts` listens to how loud the microphone is and knows at once that
  you started to talk. The words come half a second later or more, so the needle
  of the engine stops in the green and waits for them.
- `public/sounds/` has the noises and `public/music/` has the tunes. I made them
  with ElevenLabs (elevenlabs.io) before the game, so the game does not call it.
  `src/sound/sound.ts` plays them and makes the beeps in code, and
  `src/sound/music.ts` is the band: one tune for the waiting room, one for the
  flight and three for the end.
- `src/game/` is the plane, Gary's panic and the landing score. The kinds of
  flights and the weather are in `src/game/modes.ts`, the repairs in
  `src/game/repairs.ts`, the trouble and the luck in `src/game/situations.ts`,
  the points in `src/game/points.ts`. `src/scene/` is the 3D, made in code with
  Three.js, with no model files. `src/scene/clay.ts` is the small sculpting tool
  that the characters, animals and props are made with. The tower is in
  `src/scene/tower.ts`, and he stands wherever the page has a `Booth`.
- `src/report.ts` and `src/sentry.ts` tell me with Sentry when the game breaks for
  somebody. Only the error, the place in the code, the browser and the version go
  out. `src/clean.ts` takes out links, emails and typed text first, and voices,
  names and IP addresses are not saved. Sentry can see the country. It only runs on talkmedown.lufutu.com,
  so your copy of the game does not write to me.
- `convex/landings.ts` saves every landing, and the result card counts the last
  100 flights live. It also counts how often the pilot was slapped by everyone
  together.

- `convex/rooms.ts` and `convex/crew.ts` are the flights with friends. A flight
  has a code for the link and a secret key that only the player's browser has, so
  only the player can say where the plane is. The plane goes to the phones once a
  second in one batch (`convex/motion.ts`), and the phones draw the way in
  between. `convex/presence.ts` knows who is still there. During the flight
  friends can only send things from fixed lists, there are limits for each friend
  and each flight, and old flights are deleted after 12 hours
  (`convex/crons.ts`).
- `convex/lobby.ts` is the waiting room. A message has at most 120 characters,
  and only people on that flight can read it. Nothing filters bad words, so send
  the link to people you know. The voices don't go through Convex, it only
  introduces the browsers to each other (`src/crew/call.ts`), so people in a call
  can find out each other's IP address. There is no relay server, so the voice
  may not connect on some company or mobile networks. When you fly by voice you
  don't hear your friends, because Gary would take their words as orders.
- `src/scene/friends.ts` and `src/scene/wardrobe.ts` make the friends and what
  they wear.
- `src/game/hazards.ts` has the things in the way and who chases you, and
  `src/game/endings.ts` has the 56 endings. `src/scene/wild.ts` has their models,
  `src/scene/encounters.ts` moves them during the flight and
  `src/scene/finale.ts` builds the last scene. The picture from the nose is a
  second camera in the same 3D world.
- `src/game/crew.ts` has the jobs, the pranks and the endings, and `src/crew/` is
  what the friends see. At the end the player's game sends the last scene
  through Convex, and every phone draws it by itself. The 3D cockpit loads after the page, and a browser
  without 3D shows the names.

Add `?timing` to the address to see how many milliseconds pass between your word
and the plane moving.

```bash
npm test
```
