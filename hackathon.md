# Hackathon log

- **Project:** Talk Me Down
- **Event:** Build Break
- **What it does:** A browser game where you are air traffic control and use your voice to help Gary, a scared passenger who takes every word literally, land a plane in 3 minutes while the pilot sleeps.
- **Live app:** https://talkmedown.lufutu.com
- **Repo:** https://github.com/lufutu/talk-me-down
- **Frontend:** Cloudflare Workers static assets
- **Convex deployment:** exciting-reindeer-462 (production)
- **Components:** @convex-dev/rate-limiter, @convex-dev/presence, @convex-dev/batched-replay
- **Partner stack:** convex, assemblyai, sentry
- **Convex features:** schema, tables, indexes, queries, mutations, internal mutations, actions, internal actions, realtime queries, cron jobs, scheduled functions, typed environment variables
- **Auth:** none
- **AI models:** assemblyai-stt-3-7-realtime-agent, assemblyai-tts-1-1
- **Started:** 2026-12-22T02:22:39Z
- **Last updated:** 2026-12-22T16:11:26Z

## Partner evidence

- **Convex:** flights with friends on their phones, with live jobs, pranks, votes and the plane on the radar (`convex/rooms.ts`, `convex/crew.ts`, `convex/motion.ts`, `convex/presence.ts`), a waiting room with looks, chat and the setup of voice calls (`convex/lobby.ts`), landings, slaps and reaction times saved with mutations and counted with live queries, an action that gets speech tokens, session limits (`convex/schema.ts`, `convex/landings.ts`, `convex/reactions.ts`, `convex/voice.ts`, `convex/limits.ts`)
- **AssemblyAI:** streaming speech to text from the browser with a short-lived token, and text to speech for the recorded voices of Gary and the pilot (`convex/voice.ts`, `src/voice/listen.ts`, `convex/gary.ts`, `scripts/gary.ts`)
- **Sentry:** errors from the live game, caught ones too, with typed text, links and IP addresses left out (`src/report.ts`, `src/sentry.ts`, `src/clean.ts`)

## Log

### 2026-12-22
I made three AI-generated concept pictures to see how the game could look: the
cockpit during play, the passenger pulling the yoke off, and the result screen.
They are pictures only, not screenshots of a running game (`make.py`,
`jobs.json`, `raw/`). There is no Git history yet, so this date comes from file
times.

### 2026-12-22 - working tree
I started the app from the Convex React and Vite template. It runs on a local
Convex backend, and numbers added from the page are saved and still there after
a reload. The page is still the template demo, there is no game code yet.
Convex features: schema, query, mutation, realtime query (`convex/schema.ts`,
`convex/myFunctions.ts`, `src/App.tsx`).

### 2026-12-22 - working tree, voice test
I replaced the template demo with a voice test. The browser sends the microphone
to AssemblyAI, plain code finds the orders in the transcript while the sentence
is still going, and a 3D plane made of boxes carries them out. The page shows
the time from the end of the word to the plane reacting. The AssemblyAI key
stays in Convex, a session ends after 3 minutes, and there is a daily limit.
I have only tested it with typed orders and a simulated speech service, so the
real delay is not measured yet. Convex features: action, internal mutation,
mutation, realtime query, rate limiter component (`convex/voice.ts`,
`convex/limits.ts`, `convex/reactions.ts`, `src/voice/`, `src/flight/`,
`src/App.tsx`).

### 2026-12-22 - working tree, first real speech test
I ran the voice test against the real AssemblyAI service, with a computer voice
reading 11 sentences that hold 12 orders, two times. The app caught all 12
orders both times. Measured from the end of the sound in the clip, the plane
reacted after about 550 ms in the middle case and 650 ms at worst, over 11
orders in the second run. The number on the page is lower, about 340 to 370 ms,
because it uses the word times from AssemblyAI. One order in the middle of a
long sentence took about 1.2 seconds. I have not tested it with a real person
or a noisy room yet (`src/voice/listen.ts`, `src/voice/commands.ts`).

### 2026-12-22 - working tree, the game
I turned the voice test into a game you can play from start to end. Gary holds
the yoke next to the sleeping pilot, you guide him with a radar, and he lands on
the runway, on the grass or in the sea. He takes words literally: "pull the
yoke" pulls it out of the plane until you say "put it back". Kind words lower
his panic, "calm down" raises it, and when he panics he does too much. If the
speech line drops, you can go on by typing. Every landing is saved in Convex,
and the result card shows how the last flights ended. Everything in 3D is made
in code. I ran one flight with a computer voice through the real AssemblyAI
service, and all 9 orders were understood. A script that follows the hints in
the game lands on the runway every time when it reacts fast, and about 8 times
out of 10 when it is slow. No real person has played it yet, and there is no
sound. Convex features: mutation, realtime query, rate limiter component
(`src/game/`, `src/scene/`, `src/ui/`, `src/App.tsx`, `convex/landings.ts`).

### 2026-12-22 - working tree, Gary gets a voice
Gary talks now. AssemblyAI text to speech read all of his lines once, through a
Convex action, and the game plays the saved files, so his voice costs nothing in
a flight. He sounds higher when he is scared and his mouth follows the sound.
The engine, alarm, snoring and landing sounds are made in code, and there is a
mute button. I also remade his hair and moustache, and added an icon and a share
picture.

The microphone can hear Gary, so the game skips words that match what he is
saying at that moment. I tested this with a computer voice through the real
AssemblyAI service. Without his voice in the microphone, all 9 orders worked
with no extra ones, after I fixed a bug that once lost "put it back". With his
voice mixed into the microphone at half volume, and no echo removal from a
browser, the orders still worked in the last run but 2 extra ones got through.
No real person has played it by voice yet, and I have not tried real speakers or
a real phone. Convex features: internal action (`convex/gary.ts`,
`scripts/gary.ts`, `public/gary/`, `src/sound/sound.ts`, `src/voice/echo.ts`,
`src/voice/commands.ts`, `src/scene/hair.ts`).

### 2026-12-22 - working tree, slaps, storms and repairs
You can now tell Gary to slap the pilot. The pilot wakes up, talks with his own
voice and flies for a few seconds, then he falls asleep again or faints. Things
also break during a flight, and there are 3 small repair games where only the
player can read the manual: cut the right wire, press buttons that have pictures
and no names, and hit the engine at the right moment. There are 5 kinds of
flights, like "Opposite day" where left is right, and 6 kinds of weather that
change how the plane flies or what the radar shows. Players without a microphone
can click ready-made orders. I also added camera shake, sparks, smoke, comic
words, confetti and more sounds.

A script that follows the hints lands on the runway or the grass at least 80
times out of 100 in every kind of flight and every weather. With a computer
voice through the real AssemblyAI service, 11 of 12 new orders worked. "Press
the duck" was written down as "dock" or "dog" with some voices, so the game now
accepts those words too. No real person has played it by voice yet, and I have
not tried a real phone. Convex features: optional fields on old rows, a table
with totals, indexes, mutation, realtime query (`convex/schema.ts`,
`convex/landings.ts`, `src/game/game.ts`, `src/game/modes.ts`,
`src/game/repairs.ts`, `src/scene/skies.ts`, `src/scene/people.ts`,
`src/ui/RepairPanel.tsx`, `src/ui/Quick.tsx`, `src/voice/commands.ts`).

### 2026-12-22 - working tree, trouble, luck and points
After playing it I saw that the same few sentences were enough to land, so I
changed that. Now 9 kinds of trouble come up in a random order, like a goose in
the cockpit, a call from Gary's mom, a "do not touch" button or a cow on the
runway, and the player has to choose what Gary does before the time is up. Every
choice can end in different ways. The weather is random, changes a few times in
one flight and mixes 2 or 3 kinds, with raining fish and rainbows as new ones.
Each flight also gets one random twist, and there are clovers, storms and things
to catch on the radar. Points come from 6 places with a combo, and there are 20
stickers and a comparison with the last 100 flights.

I tested this with scripts. One that follows the hints and answers the trouble
lands on the runway or the grass at least 95 times out of 100 in every kind of
flight. One that only steers and repeats one kind sentence finds the runway 28
times out of 100 in a normal flight, and gets about a quarter of the points. No
real person has played this version by voice yet, and I have not tried a real
phone. Convex features: optional and array fields on old rows, mutation, realtime
query (`convex/schema.ts`, `convex/landings.ts`, `src/game/situations.ts`,
`src/game/points.ts`, `src/game/stickers.ts`, `src/game/game.ts`,
`src/scene/props.ts`, `src/scene/skies.ts`, `src/ui/SituationCard.tsx`,
`src/ui/Reels.tsx`, `src/ui/Score.tsx`, `src/ui/ResultCard.tsx`).

### 2026-12-22 - working tree, new models
I kept the look of the game and made the models again, because some details were
ugly or made no sense. Gary, the pilot, the goose, the cow, the baby, the genie
and the aliens are now sculpted in code, and so are the hands, the clothes and
most of the props. The cockpit has a door, a suitcase for visitors to stand on,
a map and a real packet of peanuts, and the plane and the airport are new too.
There are still no model files.

I looked at every visitor inside the game at desktop size and at some of them at
two phone sizes. On a tall phone the camera now turns to the window for the UFO,
and on a wide phone the choices no longer cover what Gary says. All 93 tests
pass. I have not checked the speed on a real phone yet. No Convex feature
changed in this step (`src/scene/clay.ts`, `src/scene/people.ts`,
`src/scene/hair.ts`, `src/scene/limbs.ts`, `src/scene/animals.ts`,
`src/scene/props.ts`, `src/scene/cockpit.ts`, `src/scene/outdoors.ts`,
`src/scene/world.ts`, `src/scene/Stage.tsx`, `src/ui/SituationCard.tsx`).

### 2026-12-22 - working tree, a mountain and better timing
I flew past the airport and the plane disappeared from the radar, so now the
radar moves with the plane, and there is a mountain behind the runway that the
plane flies into. It is a new kind of ending, with a warning first. I also saw
that almost everything happened in the first part of the flight. Trouble now
comes at random times until just before the runway, and the stars, presents and
storms come up on the radar during the flight, not all at the start.

I measured this with 120 flights by a script in 3 kinds of flights. Before, a
normal flight had about 8 bits of trouble, and none in the last fifth of the way
in. Now it has 6 or 7, spread over the flight. The script still lands on the
runway or the grass in all 120 normal flights. All 96 tests pass. Convex
features: a new value in a validator, mutation (`convex/schema.ts`,
`convex/landings.ts`, `src/game/game.ts`, `src/game/situations.ts`,
`src/game/landing.ts`, `src/ui/Radar.tsx`, `src/scene/outdoors.ts`,
`src/scene/world.ts`).

### 2026-12-22 - working tree, far fewer words on the screen
The first screen had 120 words and a big card in front of Gary's face. Now it has
about 30 words. Gary tells the story himself in his speech bubble, each kind of
flight is a picture, and there is one big button. The rules moved behind a
question mark, as 3 pictures.

In the air, the steering buttons are arrows that show what Gary is doing now, the
weather is a row of icons, and the thermometer has a face that gets more scared.
The radar shows small arrows in the direction to fly and has no text most of the
time. In click mode the button to press next moves, so there is no written hint.
The result card shows icons and numbers, and leaves out everything that is 0.

The icons come from Phosphor Icons (MIT). I looked at the screens at desktop size
and at two phone sizes in the browser, but not on a real phone. All 96 tests
pass. No Convex feature changed in this step (`src/ui/Title.tsx`,
`src/ui/HowTo.tsx`, `src/ui/Forecast.tsx`, `src/ui/signs.ts`, `src/ui/Quick.tsx`,
`src/ui/Hud.tsx`, `src/ui/Radar.tsx`, `src/ui/Reels.tsx`,
`src/ui/ResultCard.tsx`, `src/App.tsx`).

### 2026-12-22 - working tree, a real sea, rain and snow
The sea was one flat picture that did not move, the rain was made of long boxes
and the snow was balls with visible corners. Now the sea has moving waves with
light water and foam in flat shapes, the rain makes rings on it, and a plane that
lands in it lies in the water with foam around it. The rain is drops with a thin
tail, and some of the snow is flakes with six arms. When it rained and snowed at
the same time, both fell too fast, and that is fixed too.

The sea is drawn by the graphics chip. On my Mac at 2560 x 1520 one picture of the
landing in the sea takes about 8 to 9 ms, and before it was 5 to 6 ms. I have not
checked the speed on a real phone. All 96 tests pass. No Convex feature changed in
this step (`src/scene/sea.ts`, `src/scene/falling.ts`, `src/scene/world.ts`).

### 2026-12-22 - working tree, a logo that moves
The name of the game was plain text and it covered the best score. Now it is a
logo with one picture for each letter. The letters fall in one after another, the
O is Gary shouting under his moustache, and a small plane flies a loop next to
them. The top of the first screen has its own place for the score, the logo, the
buttons and what Gary says, so nothing covers anything else.

The letters and the plane are AI-generated pictures, made with Codex from my
brief. A small script cuts them apart. I looked at the first screen at 6 sizes in
the browser, not on a real phone. The logo stands still for people who ask their
device for less motion. No Convex feature changed in this step
(`src/ui/Logo.tsx`, `src/ui/Title.tsx`, `src/index.css`, `art/title/`,
`public/title/`).

### 2026-12-22 - working tree, new colors, a loading screen and a call
The beige and dark green looked like many other pages, so I tried 3 sets of
colors in the running game and kept one. The cockpit is bubblegum pink now, with
blue chairs and a mint dashboard, and the plane and the airport have the same
pink. The logo is drawn again in white and yellow. The new letters are an
AI-generated picture made with Codex, and I changed the colors of the small plane
with a script.

The rainbow was flat, now it is 6 thick tubes that stand in clouds. While the
game loads you see a closed window shade with a plane on a bar, and the shade
goes up when the first picture is ready. If the browser has no 3D or a file is
missing, the shade says so. When you call Gary, the phone rings and you see what
it waits for, the microphone or the line, and after 15 seconds it gives up.

I looked at it on 4 screen sizes in the browser, and I tried the call and the
error with a pretend microphone and a browser without 3D. I have not tried it on
a real phone. No Convex feature changed in this step (`index.html`,
`src/loading.ts`, `src/start.tsx`, `src/ui/Calling.tsx`, `src/voice/listen.ts`,
`src/scene/kit.ts`, `src/scene/cockpit.ts`, `src/scene/world.ts`,
`src/index.css`, `art/title/`).

### 2026-12-22 - working tree, friends come along
You can now send a link to friends, and they join your flight on their phones.
You still talk to Gary, and each friend has a job: the engine, the passengers,
the radar or Gary himself. When everybody does their job the flight gets easier.
But every phone also has a mischief button with 14 things and 9 places, so there
are 126 pranks, and nobody knows who did it until the plane is down. The ending
is made from how the plane landed, what was thrown the most and where. Friends
also vote on what Gary does when the player says nothing.

This is the first part of the game where Convex connects people while they play.
Every tap is a mutation, the player's game sees it with a live query, and the
plane goes back to the phones in batches of one second. A script flew 60 flights
of each kind. With a crew that works together it landed on the runway 59 times,
with one saboteur 51 times, and when everybody only throws things 4 times.

I tried it with the player and 2 friends in 3 browser tabs on one computer: the
jobs, a prank, a vote, a repair and the list of who did what. I have not tried it
on real phones or over the internet yet, and nobody has played it with real
friends. Convex features: 5 new tables, indexes, queries, mutations, internal
mutation, cron job, scheduler, components for presence, batched replay and rate
limits (`convex/schema.ts`, `convex/rooms.ts`, `convex/crew.ts`,
`convex/motion.ts`, `convex/presence.ts`, `convex/crons.ts`, `convex/limits.ts`,
`src/game/crew.ts`, `src/crew/`).

### 2026-12-22 - working tree, a waiting room
Friends had an empty page while they waited. Now each one picks a name and a
look first, and then sits down behind Gary and the pilot. There are 4 seats, and
every new friend shows up on all screens at once. With friends on board the back
of the plane is open and the camera is higher, so everybody can be seen. While they wait
they can chat, talk by voice and make their character wave, dance, jump, spin,
laugh or faint. The friends also stay in their seats during the flight, and they
throw their arms up when Gary panics.

The looks, the messages and the moves are rows in Convex, and every screen reads
them with live queries. The voice goes from browser to browser, and Convex only
carries the messages that connect them.

I tried it with the player and 1 friend in 2 browser tabs and 4 pretend friends
from a script, on phone and computer sizes: a full plane, a taken name, messages
that are too long or too many, and wrong keys. The voice call connected between
the 2 tabs with a test tone, not with a real microphone. I have not tried it on
real phones or between 2 networks yet. Convex features: 3 new tables, indexes,
queries, mutations, scheduled deletes, rate limits (`convex/schema.ts`,
`convex/lobby.ts`, `convex/crew.ts`, `convex/rooms.ts`, `convex/limits.ts`,
`src/crew/`, `src/scene/friends.ts`, `src/scene/wardrobe.ts`).

### 2026-12-22 - working tree, sounds, music and "hit it"
The engine repair did not work by voice. You say "hit it" when the needle is in
the green, but the words come back 0.5 to 1 second later, and the word times
from the speech service were up to 1 second wrong in my test, so the hit was
judged at the wrong place. Now the browser listens to how loud the microphone
is, and the needle stops in the green when you start to talk and waits for the
word. I also tell AssemblyAI what kind of orders to expect, which helped with a
strong accent. In the real game with the real AssemblyAI service and a computer
voice, the needle stopped after less than 0.1 seconds, and 8 of 9 shouts were a
hit. The other one was heard as "Peep peep", so now any words count while the
needle waits. The words themselves are not faster, a turn still takes 0.5 to 1
second, and longer when Gary talks at the same time. I have not tested the fix
with a real person yet.

The game also has 58 recorded noises now, music for the waiting room and the
flight, and three tunes for a good, a messy and a bad ending. The flight music
gets faster in the last 45 seconds and quieter when Gary talks. I made the files
with ElevenLabs, the game only plays them. No Convex feature changed in this step
(`src/voice/ear.ts`, `src/voice/listen.ts`, `src/game/game.ts`,
`src/game/repairs.ts`, `src/sound/`, `public/sounds/`, `public/music/`).

### 2026-12-22 - working tree, small talk and one ending for everybody
When I said something silly Gary answered with a random confused line, and
"tell me a joke" got no answer at all. Now the game finds out what a sentence is
about from lists of words, and Gary has 78 new recorded lines for about 50
topics, like his name, pizza, insults or the meaning of life. No AI model
answers here, because the free AssemblyAI credit does not pay for language
models. I also fixed some false orders: "I left my keys at home" does not turn
the plane left any more. I tested 8 sentences with the real AssemblyAI service
and a computer voice, 7 silly ones and one order, and Gary reacted to all 8 the
right way.

The end of a flight looked different for each person: the player saw the plane
in the sea with Gary alone, and the friends saw a small card over the cockpit.
Now the player's game sends the last scene and the numbers to Convex, and all
screens show the same landing, the same title and the same card, with all
friends next to Gary. They can still move and chat there. I checked the runway,
the grass, the sea and the mountain with the player, 1 friend in a second tab and
3 pretend friends from a script, on computer and phone sizes. I have not tried it
with real people on real phones yet. Convex features: a bigger schema, mutation,
realtime query (`src/game/chatter.ts`, `src/game/lines.ts`, `convex/schema.ts`,
`convex/rooms.ts`, `src/crew/Host.tsx`, `src/crew/Cabin.tsx`,
`src/ui/ResultCard.tsx`, `src/scene/world.ts`).

### 2026-12-22 - online
The game is online at https://talkmedown.lufutu.com. The backend runs on a Convex
production deployment and the page is on Cloudflare, on a subdomain of my own
site. The key for AssemblyAI is an environment variable in Convex, it is not in
the page or in this repo. Before I made the repo public I searched all files and
the Git history for keys and private data. No Convex feature changed in this step
(`wrangler.jsonc`, `public/_headers`, `index.html`, `package.json`).

### 2026-12-22 - errors from real players
Now strangers play the game on devices I don't have, so I added Sentry. It tells
me when the game breaks, when the voice line fails and when two friends can't
connect a call. By default it would also send the IP address and the address of
the page, which has the code of the flight in it, so I turned that off, and I
don't record the screen. Sentry still sees the country. A test error from the
live page arrived and pointed to the right line of the code. I sent test errors with an email, a link and a message
in them to a pretend server, and none of the three was in what arrived. One page
sends 5 errors at most. I also changed the icon to the shouting O from the title.
No Convex feature changed in this step (`src/report.ts`, `src/sentry.ts`,
`src/clean.ts`, `vite.config.ts`, `public/icon.png`).

### 2026-12-22 - things in the way and 56 endings
I played it a few times and every flight felt the same, because a good player
always landed on the same runway with the same two endings. Now there are 6
things to fly around, 4 that chase you when you are too low or too high, and 56
endings with 10 new kinds of places, like the back of a whale or a pink moon. The
order is random on every flight, and an ending you have not seen comes first. A
small camera in the nose shows what is in front, and "dodge" is a new word for
Gary. He has 25 new recorded lines.

I let a player made of code fly 100 times with quick answers: 81 flights reach
the runway, 13 the grass, and the rest end somewhere else. With slow answers it
is 43 and 31, so the game is harder than before. In a row of 20 flights it now
sees 12 or more different endings. I looked at the new scenes on computer and
phone sizes, and a friend in a second tab saw the same radar and the same whale.
I have not tried it with real people yet. Convex features: schema, mutation,
realtime query (`src/game/hazards.ts`, `src/game/endings.ts`,
`src/scene/wild.ts`, `src/scene/encounters.ts`, `src/scene/finale.ts`,
`src/ui/NoseCam.tsx`, `src/ui/Album.tsx`, `convex/schema.ts`, `convex/rooms.ts`,
`convex/landings.ts`).

### 2026-12-22 - a face for the player
Gary, the pilot and the friends had faces, but the player had none, not even in
the waiting room. Now the player is an old control tower with a moustache. He
comes up from behind the radio when you talk, his mouth moves with the
microphone, and he gets a shock when Gary pulls the yoke out. In the waiting
room all friends see him too, with your chat line over his head. He is drawn in
the same picture as the plane, so there is no second 3D canvas.

I opened a real room with two browsers and the friend saw the tower talk. The
microphone part I only tried with a pretend signal, not with a real voice yet. No
Convex feature changed in this step (`src/scene/tower.ts`, `src/ui/Booth.tsx`,
`src/scene/Stage.tsx`, `src/crew/Talk.tsx`, `src/crew/Crew.tsx`).

### 2026-12-23 - a passport
The points and stickers of a flight were gone from the screen when the next one
started, so there was no way to look back. Now every flight puts a stamp in a
passport, and a tap on it shows the points, the weather, the friends and the
stickers of that flight. It has a page for records and one for the 56 endings.
The 23 stickers are pictures of the models in the game now, and you can drag them
onto the pages, turn them, resize them and peel them off.

The passport is saved in the browser and not on the server, so there is no login.
The stickers of a flight go to the friends through the room, so they get the
stamp in their own passport too. Convex features: schema, mutation, realtime
query (`src/ui/Passport.tsx`, `src/ui/PassportPages.tsx`, `src/ui/Stickers.tsx`,
`src/ui/records.ts`, `src/scene/stickers.ts`, `src/crew/Host.tsx`,
`src/crew/Crew.tsx`, `convex/schema.ts`, `convex/rooms.ts`).
