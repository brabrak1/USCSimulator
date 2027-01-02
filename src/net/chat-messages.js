// Everything players can say to each other. There is no typing: a browser sends
// only the short id of one of these, the server refuses any other, and the other
// browsers look the words up here. So nobody can put words of their own on
// someone else's screen.
// To add or change one, edit this list (at most 9 in a group: they are picked with
// the keys 1 to 9). Never give an old id a new meaning; ids are [a-z0-9-], unique.
// Keep them kind: nothing here should sting when it is sent over and over.
export const CHAT_GROUPS = [
  { name: 'Greetings', messages: [
    ['hi', 'Hi!'], ['how-are-you', 'Hey, how’s it going?'], ['nice-to-meet', 'Nice to meet you!'], ['fight-on', 'Fight On!'],
    ['first-time', 'It’s my first time here!'], ['good-luck', 'Good luck!'], ['see-you', 'See you around!'], ['bye', 'Bye!'],
  ] },
  { name: 'Replies', messages: [
    ['yes', 'Yes!'], ['no', 'No'], ['maybe', 'Maybe'], ['sure', 'Sure, let’s go!'],
    ['no-thanks', 'No thanks'], ['thanks', 'Thank you!'], ['sorry', 'Sorry!'], ['lol', 'LOL'],
  ] },
  { name: 'Hang out', messages: [
    ['follow-me', 'Follow me!'], ['wait-for-me', 'Wait for me!'], ['where-to', 'Where are you headed?'], ['explore', 'Want to explore together?'],
    ['lost', 'I’m lost!'], ['meet-tommy', 'Meet at Tommy Trojan!'], ['over-here', 'Over here!'], ['one-sec', 'One sec'],
  ] },
  { name: 'Campus', messages: [
    ['late', 'I’m late for class!'], ['coffee', 'I need coffee'], ['study', 'Want to study at Leavey?'], ['hungry', 'Let’s get food!'],
    ['village', 'Let’s go to the Village!'], ['beat-bruins', 'Beat the Bruins!'], ['nice-day', 'What a nice day!'], ['finals', 'Finals are coming…'],
  ] },
  { name: 'Play', messages: [
    ['race', 'Race you there!'], ['scooters', 'Let’s ride scooters!'], ['dps', 'DPS is coming!'], ['watch-this', 'Watch this!'],
    ['look-out', 'Look out!'], ['awesome', 'That was awesome!'], ['good-game', 'Good game!'], ['again', 'Again!'],
  ] },
];
const TEXTS = new Map(CHAT_GROUPS.flatMap((g) => g.messages));
// The words of a message, or null when there is no such message
export const chatText = (id) => TEXTS.get(id) ?? null;
