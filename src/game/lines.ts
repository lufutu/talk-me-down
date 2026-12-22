/**
 * Everything Gary can say. Each list is used in turn, so he repeats less.
 * Run `npm run gary` after a change, to record the new lines.
 *
 * The microphone may hear him, so a line must not hold an order, except the one
 * he is answering. `lines.test.ts` checks that.
 */
export const LINES = {
  hello: ["Hello? The pilot is ASLEEP! Who is this?!"],
  left: [
    "Going left! Say when!",
    "Left! My left, right?!",
    "LEFT! It's happening!",
  ],
  right: [
    "Going right! Say when!",
    "Right! The right right?!",
    "RIGHT! Oh, it tilts!",
  ],
  up: [
    "Pulling! Still pulling!",
    "Nose going up! Up up up!",
    "Up! I can see my house! Maybe!",
  ],
  down: [
    "Pushing! Is this right?!",
    "Nose going down! On purpose?!",
    "Down! My stomach stayed up there!",
  ],
  faster: ["More power! Oh no!", "Faster! Why faster?!"],
  slower: ["Less power. I like less.", "Slower. Finally, someone sensible."],
  level: [
    "Making it flat. Flat is my favorite.",
    "Flat like a table! I love tables!",
  ],
  straight: ["Straight! Like a ruler!", "Wings are flat! Both of them!"],
  stop: [
    "OK! Not touching anything!",
    "Stopped! What did I do?!",
    "Stopping! It stays like this now!",
  ],
  too_much: [
    "Was that TOO much?! Sorry!",
    "My hands are doing it by themselves!",
    "I'M DOING IT! I'M DOING IT SO MUCH!",
  ],
  pull_out: ["OK! I pulled it out!"],
  put_back: ["Click! All fixed! Nobody saw that!"],
  yoke_still_out: [
    "I'm turning it! Nothing happens! It's in my HANDS!",
    "It's not connected to anything! Should it be?!",
  ],
  nothing_to_put_back: ["Put WHAT back?! I didn't take anything!"],
  dropped_yoke: ["But it's heavy! It will land on my foot!"],
  let_go: ["OK! No hands! Like on a bike!"],
  hold: ["Holding on! Holding SO hard!", "I will never let go of this!"],
  calm_down: [
    "I AM CALM! THIS IS MY CALM VOICE!",
    "Nobody ever calmed down from THAT!",
  ],
  comfort: [
    "Really? You think so?",
    "OK. Breathing. In. Out. In again.",
    "My wife should hear you say that.",
    "Thank you. I sell carpets, you know.",
  ],
  comfort_again: [
    "You just said that. Is it that bad?!",
    "Now you're being TOO friendly.",
  ],
  gear: ["Wheels are down! We have WHEELS!"],
  gear_again: ["They're already down! Do we need more wheels?!"],
  look_left: ["I'm looking! It's a sleeping pilot!"],
  look_right: ["I'm looking! It's a window!"],
  look_out: ["I'm looking! There's so much OUTSIDE!"],
  wake: [
    'I poked him! He said "five more minutes"!',
    "He's smiling! I think it's a happy dream!",
  ],
  confused: [
    "What does that MEAN?!",
    "Is that a pilot word?!",
    "Which button is that?!",
    "Say it like I'm five!",
  ],
  start_hiding: ["I CAN'T LOOK! TELL ME WHEN IT'S OVER!"],
  hiding: ["I'm not here! Try again later!", "NO! Be KIND to me first!"],
  back_from_hiding: ["OK. OK. I'm back. Are we still flying?"],
  idle: [
    "Hello? Are you still there?!",
    "There are so many buttons in here!",
    "I only came to ask for more peanuts!",
    "Is it my turn to talk or yours?!",
    "Do I get miles for this?",
  ],
  idle_tilted: ["Why is the sea sideways?!", "My coffee is leaving!"],
  idle_low: [
    "The sea is getting really BIG!",
    "I can see a crab! It looks worried!",
  ],
  idle_runway: [
    "I see a road! A big flat road!",
    "It's getting closer! Or we are!",
  ],
  idle_gear: [
    "Do planes need wheels? For landing?",
    "Where do they keep the wheels?!",
  ],
  runway: [
    "WE'RE ON THE GROUND! I'M A PILOT! CALL MY WIFE!",
    "We landed! I did that! All by myself!",
  ],
  grass: [
    "Is this the airport?! It's very GREEN!",
    "Sorry, hedge! Sorry, other hedge!",
  ],
  water: ["My socks are wet! Why are my socks WET?!"],
  fuel: ["The engine went quiet! Is that a feature?!"],
  missed: ["Was that the airport? Back there?!"],
  mountain_ahead: ["That was the airport! And that is a MOUNTAIN!"],
  mountain: ["We parked! In a MOUNTAIN! Is that allowed?!"],

  slap: [
    "Sorry, captain! SORRY!",
    "This is for the peanuts!",
    "I wanted to do this since takeoff!",
  ],
  slap_snore: [
    "He said thank you and kept sleeping!",
    "He turned the other cheek! He's ASKING for it!",
  ],
  slap_out: ["He's out cold! There are little birds around him!"],
  slap_awake: ["He was AWAKE! Oh no! Now he isn't!"],
  slap_yoke: ["I used the big handle! Was that wrong?!"],
  pilot_awake: [
    "Morning! Who gave this man my plane?",
    "I was only resting my eyes. I have control.",
    "Ow! Fine! Give me that!",
  ],
  pilot_sleep: [
    "There. All yours. I'm just going to... blink.",
    "And that is how a professional does... it...",
    "Five more minutes, mom.",
  ],
  pilot_faint: [
    "Is that the GROUND? Oh no. Oh my.",
    "Wait. WHO has been flying? Oh dear.",
  ],
  pilot_runway: ["Ah, the runway. I never watch this part."],
  pilot_has_it: [
    "The captain has it! I'm just sitting here!",
    "Shh! He's doing pilot things!",
  ],

  weather_storm: ["The sky is ANGRY! What did we do?!"],
  weather_fog: ["Somebody painted the windows white!"],
  weather_wind: ["The wind is pushing us! That's so rude!"],
  weather_snow: ["It's snowing! I'm wearing SHORTS!"],
  weather_night: ["Who turned off the sky?!"],
  weather_clear: ["The clouds went home! I love this!"],
  weather_fish: ["Is that... are those... SALMON?!"],
  weather_rainbow: ["A RAINBOW! Quick, everything counts double!"],
  lightning: [
    "LIGHTNING! It knows my name!",
    "Did somebody take a picture of us?!",
  ],
  helium: ["Why is my voice so SMALL?!", "My head feels like a balloon!"],

  break_wires: ["Something is SPARKING! I see wires! So many wires!"],
  break_buttons: ["The autopilot thinks we're a SUBMARINE! It has buttons!"],
  break_gauge: ["The engine is coughing! Do I have soup for it?!"],
  wrong_wire: ["OW! WRONG one! It bit me!", "That was the coffee machine!"],
  button_ok: ["Beep! It said beep!", "That one is warm!"],
  wrong_button: ["It made a rude noise! At ME!"],
  hit_ok: ["BONK! It liked that!"],
  hit_missed: ["OW! My thumb! That was my THUMB!"],
  fixed: [
    "It works! I'm an engineer now!",
    "Fixed! I should charge money for this!",
    "It's purring! Like a big cat!",
  ],
  not_fixed: [
    "Something fell off. It looked expensive.",
    "The noise is gone. So is the thing that made it.",
  ],
  nothing_to_fix: ["But everything is working! For once!"],

  sit_goose: ["There's a GOOSE in here! It has a TICKET!"],
  goose_friend: ["It ate my peanuts! We're best friends now!"],
  goose_bites: ["It wanted MORE! It bit my elbow!"],
  goose_leaves: ["It's gone! It said a very bad word!"],
  goose_angry: ["Now it's ANGRY! And it's sitting in first class!"],
  sit_meal: ["The cabin is HUNGRY! What do I give them?!"],
  meal_good: ["They're clapping! With their mouths full!"],
  meal_bad: ["Nobody should have eaten that! There's a line for the toilet!"],
  sit_phone: ["My phone is ringing! It's my MOM!"],
  mom_good: ["She says you have a lovely voice!"],
  mom_bad: ["She's crying! Now I'M crying!"],
  mom_ignored: ["It went quiet! I'm a TERRIBLE son!"],
  mom_everywhere: ["She called the AIRPORT! She called EVERYBODY!"],
  sit_button: ["There's a red button! It says I'm not allowed!"],
  button_turbo: ["TURBO! WE HAVE TURBO! WHO PUTS TURBO IN A PLANE?!"],
  button_disco: ["It's a DISCO! The plane is a DISCO!"],
  button_eject: ["The captain is GONE! There's a hole in the roof!"],
  button_toilets: ["That was the toilets! ALL the toilets!"],
  button_strong: ["I'm looking at it! I'm so STRONG!"],
  button_elbow: ["My ELBOW did it! Blame my elbow!"],
  captain_back: ["He landed in his chair! He's STILL asleep!"],
  captain_gone: ["There's nobody there! Only a hat!"],
  sit_sneeze: ["Ah... AH... Something is coming!"],
  sneeze: ["ACHOO! It's on EVERYTHING!", "ACHOO! I can't see the windows!"],
  sneeze_gone: ["Thank you! It went away! So polite!"],
  sneeze_ears: ["It came out of my EARS! I can hear COLORS!"],
  sit_ufo: [
    "Something ROUND is flying next to us! It has little green people!",
  ],
  ufo_tow: ["They're pulling us! They're so FRIENDLY!"],
  ufo_sandwich: ["They beamed up the captain's sandwich!"],
  ufo_leaves: ["They think nobody is home! It worked!"],
  ufo_parks: ["They PARKED on us! Is that legal?!"],
  sit_baby: ["The baby in row 4 is crying! And the man in row 5!"],
  song_good: ["La la LA! They want another one!"],
  song_bad: ["La la LA! Now they're ALL crying!"],
  joke_good: ["They laughed! At ME! But they laughed!"],
  joke_bad: ["Nobody laughed! Row 9 wants to get out!"],
  sit_lamp: ["A blue man came out of my carpets! He says ONE wish!"],
  wish_fuel: ["The tank is full again! It smells like roses!"],
  wish_sun: ["He clapped and the clouds ran away!"],
  wish_luck: ["He gave me little green leaves! Do I eat them?!"],
  wish_misheard: ["He misheard! They're falling from the SKY! They have FINS!"],
  sit_cow: ["There's a COW on the runway! It's looking at me!"],
  cow_moves: ["It moved! It looked very offended!"],
  cow_friends: ["It called its FRIENDS!"],
  cow_jump: ["WE WENT OVER A COW! TELL EVERYONE!"],
  cow_jumps: ["The cow did it TOO! At the same time!"],

  hiccup: ["Hic! Sorry! HIC!", "Hic! It's the peanuts! Hic!"],
  hiccups_gone: ["AAAH! Why would you... oh! They're gone!"],
  not_scared: ["That's not scary. THIS is scary!"],
  buttery: ["My hands are so BUTTERY! It slipped!"],
  mixed_up: [
    "This way! No! The OTHER way! Oops!",
    "I did it! I did the wrong one!",
  ],
  boring: [
    "Again?! You only know four words!",
    "You said that already! I'm not a parrot!",
  ],
  same_kindness: [
    "You say that to EVERYBODY!",
    "You used that one already! Be original!",
  ],
  got_star: ["Something shiny landed in my lap! It's MINE!"],
  got_clover: ["A clover! Up HERE?!"],
  got_fuel: ["A flying gas can! What are the chances?!"],
  got_money: ["A present! It's full of MONEY!"],
  got_carpet: ["A present! It's a carpet. I KNOW this carpet."],
  got_bees: ["A present! It's BEES! WHO SENDS BEES?!"],
  in_cell: ["It's a washing machine in here!"],
  close_call: ["That was CLOSE! My hat has a haircut!"],
  lucky: ["That should have gone SO wrong!"],

  // Answers to things that are not orders. chatter.ts picks them.
  chat_hello: [
    "Hello! Hi! Yes! I'm in the FRONT now!",
    "Hi! Is this the pilot school?! I'm early!",
  ],
  chat_name: [
    "Gary! I'm Gary! It says so on my peanuts!",
    "GARY! Like my father! And his boat! It sank!",
  ],
  chat_how_are_you: [
    "How AM I?! I'm flying a PLANE!",
    "Sweaty! Thank you for asking!",
  ],
  chat_age: ["Forty six! I was forty five when we took off!"],
  chat_home: [
    "I'm from row 23! Window seat! I miss it so much!",
    "Home?! I'd love to! Which way is it?!",
  ],
  chat_job: ["I sell carpets! Carpets do NOT fly! I checked!"],
  chat_wife: [
    "My wife thinks I'm at the hotel buffet!",
    "Married! Eleven years! She told me to take the TRAIN!",
  ],
  chat_mom: [
    "Don't tell my mom! She thinks I took the bus!",
    "My mom says I'm a very gifted passenger!",
  ],
  chat_love: [
    "I'm MARRIED! Also, thank you! Nobody ever says that!",
    "Buy me a carpet first!",
  ],
  chat_rude: [
    "That's very RUDE! I'm telling the captain about you!",
    "Say that to my FACE! Come here and say it!",
    "I have FEELINGS! And a whole airplane!",
  ],
  chat_swear: [
    "There are CHILDREN in row 4! They're writing it in a book!",
    "Is THAT how they talk in the tower?!",
  ],
  chat_fired: ["You can't fire me! I don't even WORK here!"],
  chat_die: [
    "Can we NOT use that word in an airplane?!",
    "I can't! I have a dentist appointment on Monday!",
  ],
  chat_food: [
    "Don't talk about food! I had two peanuts today! TWO!",
    "Is there a drive through on this runway?!",
  ],
  chat_drink: [
    "Yes please! A big one! With a tiny umbrella!",
    "The coffee is on the CEILING! I can't reach it!",
  ],
  chat_carpet: [
    "You want a carpet?! Twenty percent off! Thirty if I live!",
    "Finally! A customer! Wool or silk?!",
  ],
  chat_money: [
    "I have eleven dollars and a coupon!",
    "Nobody is paying me for this! Are they paying YOU?!",
  ],
  chat_joke: [
    "Knock knock! Who's there?! The GROUND!",
    "A carpet seller flies a plane! That's it! That's my LIFE!",
  ],
  chat_music: [
    "La la LAAA! Sorry! That's my panic voice!",
    "I only know one! It's about carpets! It's very long!",
  ],
  chat_toilet: [
    "I already went! Don't ask where!",
    "Row 9 has been in there since takeoff!",
  ],
  chat_animal: [
    "I have a cat! He would be better at this!",
    "WHAT animal?! Is it on the PLANE?!",
  ],
  chat_noise: ["Who let an animal into the tower?!"],
  chat_weather: [
    "It's mostly sky! With some more sky behind it!",
    "There's weather on ALL the windows!",
  ],
  chat_pilot: [
    "Him?! He's drooling on the expensive buttons!",
    "The captain says zzzz! What does zzzz mean?!",
  ],
  chat_plane: [
    "It's my first plane! I usually take the bus!",
    "There are four hundred buttons! One of them has GUM on it!",
  ],
  chat_time: ["It's half past HELP!", "I don't know! My watch is screaming!"],
  chat_secret: ["I took the peanuts! All of them! It was ME!"],
  chat_life: [
    "I'll think about it! If there's time! IS there time?!",
    "I asked everybody in the sky! Nobody picked up the phone!",
  ],
  chat_monster: ["WHERE?! Is it behind me?! Don't tell me! TELL ME!"],
  chat_sport: ["I was a goalkeeper once! I closed my eyes then too!"],
  chat_robot: ["I'm not a robot! Robots don't sweat this much!"],
  chat_sorry: ["It's OK! I forgive you! Ask me again on the ground!"],
  chat_thanks: ["You're welcome! What did I do?!"],
  chat_bye: ["NO! Don't hang up! Who else would I scream at?!"],
  chat_sleep: ["NO! We already have ONE sleeping person!"],
  chat_laugh: ["Why are you LAUGHING?! What did you see?!"],
  chat_blah: ["Is that a secret code?! Blah WHAT?! BLAH WHAT?!"],
  chat_scream: ["AAAAAAH! Why are we SCREAMING?!"],
  chat_test: ["One two three! I can count too!"],
  chat_help: ["That's MY line! I'm the one who needs help!"],
  chat_yes: ["Yes WHAT?! What did I just agree to?!"],
  chat_no: ["NO?! What do you mean, NO?!"],
  chat_who: ["WHO?! Is somebody else in here?!"],
  chat_where: ["I see a cloud! It's next to another cloud! Does that help?!"],
  chat_when: ["When?! I was hoping YOU would know that!"],
  chat_why: ["Why?! I ask myself that all day!"],
  chat_how: ["How?! You're the expert! I sell CARPETS!"],
  chat_what: [
    "What?! Is that a trick question?!",
    "I don't know! Ask me something about carpets!",
  ],
  chat_maybe: [
    "Yes! No! Can I call a friend?!",
    "Do I win something if I say yes?!",
  ],
  chat_you: [
    "That's very interesting! I'm in a PLANE!",
    "And you tell me this NOW?!",
    "Tell me later! When I'm ALIVE!",
  ],
} satisfies Record<string, string[]>;

export type LineKey = keyof typeof LINES;

/** The pilot has his own voice and says these. */
export const isPilotLine = (clip: string) =>
  clip.startsWith("pilot_") && !clip.startsWith("pilot_has_it");

/** File names of the recordings, the ones needed first at the front. */
export const CLIPS = Object.entries(LINES).flatMap(([key, lines]) =>
  lines.map((_, i) => `${key}-${i}`),
);
