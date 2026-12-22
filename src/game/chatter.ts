/**
 * What a sentence without an order is about. Gary has a recorded answer for
 * each topic, so he answers at once, and a silly question costs nothing.
 */
import type { LineKey } from "./lines.ts";

/** Any of these words, with or without an s. */
const any = (list: string) =>
  new RegExp(`\\b(?:${list.trim().replace(/\s+/g, "|")})s?\\b`);

/** The first one that fits is the topic, so the special ones come first. */
const TOPICS: [RegExp, LineKey][] = [
  [/\b(your name|who are you|who is this|who am i talking)\b/, "chat_name"],
  [/\bhow old\b|\byour age\b|\bbirthday\b/, "chat_age"],
  [
    /\bhow (are|do) you (doing|feel\w*|today|now)\b|\bhow are (you|things)\b|\b(are )?you (ok|okay|alright|all right)$|\bhow('?s| is) (it going|life)\b|\bwhat'?s up\b/,
    "chat_how_are_you",
  ],
  [/\bwhere (are|do) you (from|live|come)\b|\bwhere.*\bfrom\b/, "chat_home"],
  [/\bwhat do you do\b|\byour (job|work)\b|\bdo you work\b/, "chat_job"],
  [/\bwhat time\b|\bhow long\b|\bhow much time\b/, "chat_time"],
  [/\bfired\b|\bfire you\b|\bi quit\b/, "chat_fired"],
  [/\*{2,}|\b(fuck|shit|bitch|bastard|asshole|damn|crap|bloody)/, "chat_swear"],
  [/\bshut up\b|\bhate you\b|\byou suck\b|\bbe quiet\b/, "chat_rude"],
  [
    any(
      "stupid idiot dumb moron ugly loser useless fool foolish fat lazy crazy coward clown terrible worst noob silly weirdo smelly",
    ),
    "chat_rude",
  ],
  [/\bmeaning of life\b/, "chat_life"],
  [
    any("wife husband married girlfriend boyfriend kid children family single"),
    "chat_wife",
  ],
  [any("mom mum mommy mummy mother mama dad daddy father"), "chat_mom"],
  [
    /\blove you\b|\bmarry me\b|\bkiss\b|\bhug\b|\b(cute|handsome|beautiful|gorgeous|sexy|sweetheart|darling)\b/,
    "chat_love",
  ],
  [any("carpet rug discount"), "chat_carpet"],
  [
    any(
      "die dying dead death crash crashing explode survive kill killed doomed funeral",
    ),
    "chat_die",
  ],
  [any("joke funny"), "chat_joke"],
  [any("sing song music dance dancing rap guitar karaoke"), "chat_music"],
  [
    any("toilet pee poop bathroom restroom fart farted diarrhea pants"),
    "chat_toilet",
  ],
  [
    any(
      "beer wine coffee tea drink drunk vodka whisky whiskey cocktail juice soda cola thirsty",
    ),
    "chat_drink",
  ],
  [
    any(
      "food hungry eat eating ate pizza burger sandwich peanut lunch dinner breakfast snack cake noodle rice soup taco sushi chocolate cheese banana egg bread potato pineapple icecream cookie chicken bacon",
    ),
    "chat_food",
  ],
  [
    any(
      "money dollar euro rich poor bitcoin crypto salary price pay paid buy sell million taxes tax",
    ),
    "chat_money",
  ],
  [any("meow woof moo quack oink bark ribbit neigh"), "chat_noise"],
  [
    any(
      "ghost monster zombie dinosaur alien vampire dragon witch godzilla shark ufo",
    ),
    "chat_monster",
  ],
  [
    any(
      "cat dog bird horse monkey elephant pig cow goat sheep animal pet snake lion tiger bear penguin hamster rabbit goose duck fish spider frog",
    ),
    "chat_animal",
  ],
  [
    any("robot ai chatgpt siri alexa computer internet bot human"),
    "chat_robot",
  ],
  [
    any(
      "football soccer basketball tennis golf game sport gym messi ronaldo olympics goal",
    ),
    "chat_sport",
  ],
  [any("secret truth confess lie lying steal stole"), "chat_secret"],
  [any("god pray universe philosophy destiny heaven believe"), "chat_life"],
  [
    any("sleep sleepy tired nap bed dream dreaming bored boring yawn pillow"),
    "chat_sleep",
  ],
  [
    any("weather rain raining sunny snow snowing cloud cold windy temperature"),
    "chat_weather",
  ],
  [any("pilot captain"), "chat_pilot"],
  [
    any("plane airplane airport engine button wing cockpit passenger flight"),
    "chat_plane",
  ],
  [/\b(ha ?ha\w*|he ?he\w*|lol|lmao|laugh\w*)\b/, "chat_laugh"],
  [/\b(bla+h?|la la|yada|abracadabra|gibberish|banzai)\b/, "chat_blah"],
  [/\ba{3,}h*\b|\bah ah\b|\bscream/, "chat_scream"],
  [/\btest(ing)?\b|\bone two\b|\bcan you hear\b|\bhear me\b/, "chat_test"],
  [any("sorry apologize apologies forgive"), "chat_sorry"],
  [/\bthank|\bthanks\b|\bcheers\b/, "chat_thanks"],
  [
    /\b(good ?bye|bye|see you|good ?night|hang up|leave you|leaving|going home|farewell|ciao)\b/,
    "chat_bye",
  ],
  [/\bhelp\b|\bmayday\b|\bsos\b/, "chat_help"],
  [/^(hey |hi |so |and |but |gary )*(who|whose)\b/, "chat_who"],
  [/^(hey |hi |so |and |but |gary )*where\b/, "chat_where"],
  [/^(hey |hi |so |and |but |gary )*when\b/, "chat_when"],
  [/^(hey |hi |so |and |but |gary )*why\b/, "chat_why"],
  [/^(hey |hi |so |and |but |gary )*how\b/, "chat_how"],
  [/^(hey |hi |so |and |but |gary )*(what|which)\b/, "chat_what"],
  [
    /^(hey |hi |so |and |but |gary )*(do|does|did|are|is|am|can|could|would|will|have|has|should|were|was) (you|we|i|he|she|it|they|there|the|this|that|your)\b/,
    "chat_maybe",
  ],
  [/\b(hello|hi|hey|howdy|greetings|yo|hallo|hola)\b/, "chat_hello"],
  [/^(yes|yeah|yep|yup|sure|of course|ok|okay|fine)\b/, "chat_yes"],
  [/^(no|nope|nah|never)\b/, "chat_no"],
  [/\b(i|i'?m|i'?ve|i'?ll|my|me|mine)\b/, "chat_you"],
];

export function topicOf(text: string): LineKey | null {
  const plain = text
    .toLowerCase()
    .replaceAll("’", "'")
    .replace(/[^a-z'* ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return TOPICS.find(([words]) => words.test(plain))?.[1] ?? null;
}

const SCARY = new Set<LineKey>([
  "chat_die",
  "chat_monster",
  "chat_rude",
  "chat_swear",
  "chat_scream",
  "chat_fired",
  "chat_bye",
]);
/** How much panic a topic adds. Small talk keeps his mind off the sea. */
export const feelingOf = (topic: LineKey) => (SCARY.has(topic) ? 3 : -2);
