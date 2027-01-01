// A short example case, written for this tool. Shows every part of a case.
import { newCase, newCard, newSearch, newResponse, uid } from '../model.js?v=202701012214';

export function demoCase() {
  const c = newCase('The Last Encore');
  c.caseId = 'CB-01';
  c.author = 'Ivan & Claude';
  c.difficulty = 'Gumshoe';
  const card = (type, name, role, text, src, extra = {}) => {
    const k = newCard(type);
    Object.assign(k, { name, role, text, ...extra });
    k.image.src = src;
    c.cards.push(k);
    return k;
  };
  const A = card('victim', 'Lenny "Sugar" Vance', 'The victim', 'Trumpet player at Slapsy Maxie\'s. Found cold in his hotel room with an empty bottle of **sleeping pills**.', 'kit:Male_Shady', { faceUp: true, foundAt: 32 });
  const B = card('suspect', 'Vera Lane', 'Nightclub singer', 'Sings with Lenny\'s band. Her voice says she has been crying. Her eyes say she is **calculating**.', 'kit:Female_Singer', { faceUp: true, foundAt: 26 });
  const C = card('suspect', 'Dr. Harold Pike', 'Physician', 'Pressed suit, steady hands, and a habit of checking his watch while **you** talk.', 'kit:Male_Business', { foundAt: 54 });
  const D = card('suspect', 'Sal Moretti', 'Club manager', 'Runs the floor at Slapsy Maxie\'s for people who prefer not to be named. **Not** a patient man.', 'kit:Male_Gangster', { faceUp: true, foundAt: 9 });
  const E = card('evidence', 'Rat poison', '', 'A box of strychnine rat poison. Half empty, and wiped clean of fingerprints.', 'kit:RatPoison', { foundAt: 48, weapon: true });
  const F = card('evidence', 'Chloroform', '', 'A brown bottle of chloroform. It was wrapped in a silk handkerchief embroidered "V".', 'kit:Chloroform', { foundAt: 26, weapon: true });
  const G = card('info', 'Pike blackmail', '', 'Lenny was blackmailing Dr. Pike.', '');

  c.outline = [
    '- Lenny Vance, trumpet player, is found dead in his room at the Frostonya Apartment Hotel (32). It looks like he swallowed a bottle of sleeping pills.',
    '- Lenny got his pills from Dr. Harold Pike, who also writes prescriptions for Moretti\'s people. Lenny found out and blackmailed Pike.',
    '- Vera Lane is leaving the band for a record deal. Lenny threatened to tell the label about her past. She keeps chloroform for her "migraines" and to calm the club girls; it is a red herring.',
    '- Sal Moretti is owed $2,000 by Lenny and threatened him in front of the band the night before.',
    '- Vera leaves the Frostonya by taxi at 11:40 p.m. and passes Pike on the stairs. Pike has come "to bring more pills". After midnight he laces Lenny\'s gin with strychnine, tips the pills into his bag and leaves the empty bottle to make it look like suicide.',
    '- Moretti plays cards at the Stag & Bull (22) from ten till two.',
    '- Pike took the poison back to his office in the Bradbury Building (48).',
    '- Lenny kept his record of Pike\'s payments in his horn case at Slapsy Maxie\'s (9).',
  ].join('\n');
  c.solution = { suspect: C.id, weapon: E.id, motives: ['To Keep a Secret', 'Money/Greed'] };
  c.alternates = [
    { suspect: D.id, weapon: E.id, motives: ['Mob Related', 'Money/Greed'], note: 'Moretti publicly threatened Lenny over the debt.' },
    { suspect: B.id, weapon: F.id, motives: ['To Keep a Secret', 'Revenge'], note: 'Vera had the most to lose and the chloroform is hers.' },
  ];
  c.questions = [
    { text: 'How will players find Dr. Pike?', by: 'Vera on Lenny (lie), Moretti on Lenny, search (32)', done: true },
    { text: 'How will players learn about the blackmail?', by: 'Note at (32) points to the horn case, search (9)', done: true },
    { text: 'How will players learn about the Bradbury Building office (48)?', by: 'Moretti on Pike, search of Pike', done: true },
  ];
  c.questions.push(
    { text: 'How will players learn why Pike was being blackmailed?', by: 'Black book (9), anyone on card G, search of Pike, search of Moretti', done: true },
    { text: 'How will players clear Vera and Moretti?', by: 'Search of Vera (taxi receipt), search (22), coroner\'s report (54)', done: true },
  );
  c.places = [
    { loc: 32, what: 'Crime scene, Lenny\'s room', kind: 'crime' },
    { loc: 26, what: 'Vera Lane', kind: 'suspect' },
    { loc: 9, what: 'Sal Moretti', kind: 'suspect' },
    { loc: 54, what: 'Dr. Pike, coroner\'s report', kind: 'suspect' },
    { loc: 48, what: 'Pike\'s office, rat poison', kind: 'evidence' },
    { loc: 22, what: 'Moretti\'s alibi', kind: 'lead' },
  ];

  const R = (s, k, kind, text, look = '') => {
    c.responses[s.id] = c.responses[s.id] || {};
    const list = c.responses[s.id][k.id] = c.responses[s.id][k.id] || [];
    const r = newResponse(kind); r.text = text; r.look = look; list.push(r);
  };
  // Vera
  R(B, A, 'useful', '"Lenny could play like an angel and lie like the devil. He had something on half this town, detective." She looks away. "Me included."');
  R(B, A, 'lie', '"He was sick. His doctor kept him on pills just to sleep. Some quack up at L.A. General (54)." She dabs her eyes.');
  R(B, A, 'lie', '"Ask Sal Moretti what he said to Lenny the night before. In front of the whole band."');
  R(B, B, 'useful', '"I signed with a record label last week. Lenny didn\'t take it well. That\'s not a crime."');
  R(B, B, 'lie', '"Lenny and I were through months ago. No hard feelings. He wished me luck with the record."');
  R(B, C, 'useful', '"Pike? Lenny\'s doctor. He was coming up the stairs at the Frostonya when I left that night, black bag and all."');
  R(B, D, 'useful', '"Sal is all bark. He wanted his money, and a dead man doesn\'t pay."');
  R(B, D, 'lie', '"Sal told Lenny he\'d end up face down in the Stag & Bull (22) if he didn\'t pay up."');
  R(B, E, 'useful', '"Rat poison? Detective, I sing for a living. I don\'t even cook."');
  R(B, F, 'useful', 'She goes pale. "It helps my headaches. A few drops on a handkerchief. I never gave Lenny a drop of it."');
  R(B, F, 'lie', '"Sal gave me that. Said it helps a girl sleep. Ask him where he gets it, and who else he\'s given it to."');
  R(B, G, 'useful', '"So that\'s why Pike kept coming around. Lenny said the doctor signed prescriptions for people he\'d never met."');
  // Pike
  R(C, A, 'useful', '"A tragic case. He relied on barbiturates to sleep. I warned him about mixing them with gin." He checks his watch.');
  R(C, A, 'lie', '"Lenny owed money to the worst people in this city. I would look at the company he kept at Slapsy Maxie\'s (9)."');
  R(C, B, 'useful', '"Miss Lane was afraid of him. I don\'t blame her."');
  R(C, C, 'useful', '"I treat musicians, detective. Long nights, bad habits. I keep an office in the Bradbury Building, if you need a professional opinion."');
  R(C, D, 'useful', '"Moretti pays his bills. That\'s all I know about him."');
  R(C, D, 'lie', '"Moretti asked me once what dose of sleeping pills would stop a man\'s heart. I refused to answer, of course."');
  R(C, E, 'useful', 'He studies the box a moment too long. "Common enough. Every cellar in the city has one. Where did you say you found it?"');
  R(C, E, 'lie', '"Strychnine? Then it wasn\'t the pills at all. I\'d look at whoever poured his drinks."');
  R(C, F, 'useful', '"Chloroform. Useless as a poison by mouth. Whoever owns that wanted someone quiet, not dead."');
  R(C, G, 'useful', '"Ridiculous." His jaw tightens. "Every prescription I sign is for a real patient. Talk to my lawyer."');
  // Moretti
  R(D, A, 'useful', '"Lenny owed me two grand. You think I\'d kill a guy who owes me money? Ask his sawbones, Pike. They were thick as thieves."');
  R(D, A, 'lie', '"Musicians. They all end up the same way. Pills, gin, a cheap room."');
  R(D, B, 'useful', '"Vera\'s leaving for some record label. Lenny swore he\'d sink her first."');
  R(D, C, 'useful', '"Pike? He writes prescriptions for my boys, no questions asked. Office up in the Bradbury Building (48)."');
  R(D, C, 'lie', '"Vera\'s doctor? She\'s the one who brought him around. Ask her what those two are cooking up."');
  R(D, D, 'useful', '"I said things to Lenny I shouldn\'t have. Doesn\'t mean I did anything."');
  R(D, E, 'useful', '"We got rats at the club. We got traps for that. Never seen this box."');
  R(D, F, 'useful', '"That\'s Vera\'s. She keeps it in her purse. Says it\'s for headaches."');
  R(D, G, 'useful', '"Ha! Lenny had guts. Pike writes those prescriptions for my boys, and Lenny made him pay to keep it quiet."');
  R(D, G, 'lie', '"Lenny squeezed everybody. Including Vera. Did you know that?"', B.id);

  const S = (kind, ref, text, action = 'none', target = '', extra = {}) => {
    const s = newSearch(kind);
    if (kind === 'location') s.loc = ref; else if (kind === 'suspect') { s.suspect = ref; s.image.src = 'suspect'; }
    Object.assign(s, { text, action, target, ...extra });
    c.search.push(s);
    return s;
  };
  S('suspect', B.id, 'She lets you look through her purse with a bored sigh. Lipstick, a contract from a record label, a taxi receipt from the Frostonya for 11:40 p.m. and a little brown bottle in a silk handkerchief.', 'take', F.id, { archive: true });
  S('suspect', C.id, 'His black bag holds a stethoscope, a handful of loose sleeping pills, a key ring tagged for an office in the Bradbury Building (48) and a prescription pad, every sheet already signed and made out to one of Moretti\'s men. He takes the keys back.');
  S('suspect', D.id, 'Moretti spreads his arms. "Go ahead." A roll of bills, a pistol permit and a bottle of pills prescribed by Dr. H. Pike to a Mrs. Ethel Dunn. "My aunt," he says. He doesn\'t have an aunt.');
  S('location', 32, 'Lenny\'s room smells of gin. An empty pill bottle on the nightstand is labelled "Dr. H. Pike, L.A. General (54)". Under the mattress, five crisp twenties and a note in Lenny\'s hand: "The book stays in the horn case."');
  S('location', 26, 'Vera\'s suite is all packed boxes and train timetables. In the wastebasket is a crumpled note in Lenny\'s hand: "Sign with that label and I tell them about Kansas City."');
  S('location', 9, 'The band is rehearsing without a trumpet. Lenny\'s horn case is still under the piano at Slapsy Maxie\'s. In the lining is a little black book: "H.P., $200, every Friday, or the Medical Board sees the prescriptions."', 'take', G.id, { archive: true });
  S('location', 54, 'The coroner\'s report is fresh off the typewriter. Down the hall, a man in a pressed suit is asking the nurse what it says.', 'custom', '', { instruction: 'FLIP CASE CARD C AND PLACE DR. HAROLD PIKE AT (54). REVEAL MYSTERY CARD 1. ASK PIKE 1 FREE QUESTION.', archive: true });
  S('location', 48, 'Pike\'s office is neat as a pin. In the bottom drawer, behind the medical journals, is a half-empty box of rat poison.', 'take', E.id, { archive: true });
  S('other', '', 'Nobody here knew Lenny Vance or wants to. A cab driver who nearly ran you down presses a bill into your hand to forget all about it.', 'custom', '', { instruction: 'RECEIVE 1 SCRATCH' });
  S('location', 22, 'The barman at the Stag & Bull never heard of Lenny Vance, but he knows Sal Moretti. "Played cards in the back from ten till two that night. Lost, too. Ask any of the five fellas who took his money."');

  c.briefing.body = [
    "Pull up a chair and keep your voice down. I've got a head like a cracked bell.",
    "At six this morning a maid at the Frostonya Apartment Hotel (32) found a trumpet player named Lenny \"Sugar\" Vance stone dead in his room (flip Case card A and place the crime scene marker at 32). Empty bottle of sleeping pills on the nightstand, empty glass of gin beside it. Looks like a man who played his last set and went to bed for good.",
    "Except the coroner's boy says Lenny's jaw was clenched like a bear trap and his back was arched like a drawn bow. Sleeping pills don't do that. Something else did.",
    "Lenny blew horn at Slapsy Maxie's (9) for Sal Moretti (flip Case card D and place Moretti's standee at 9). Sal runs the floor for people whose names you don't say out loud, and word is Lenny owed him money. Sal is not a patient man. Be polite. Then be less polite.",
    "His singer, Vera Lane, is holed up at the Chateau Marmont (26) (flip Case card B and place Vera's standee at 26). She was the last of the band to see him alive, and the desk clerk says she's been asking for train timetables with her breakfast. Folks don't plan a trip the day their sweetheart dies. Unless they planned it before.",
    "Toss Lenny's room while it's still warm. Ask around the club. If a snitch wants paying, a little scratch works wonders.",
    "It's a short song, detectives. Don't make it a long one. Find out who gave Lenny Vance his last encore.",
  ].join('\n');
  c.briefing.locations = [
    { loc: 9, name: '', label: 'Sal Moretti' },
    { loc: 26, name: '', label: 'Vera Lane' },
    { loc: 32, name: 'Frostonya Apartment Hotel', label: 'Crime scene' },
  ];
  c.briefing.special = 'This is a short introductory case. Place the Day marker on Day 5 with 4 detectives, Day 6 with 3 and Day 7 with 2. In Sleuth or Head-to-Head mode, place it on Day 8.';
  c.briefing.sleuthDay = 8;
  c.mystery.push({ id: uid('mys'), title: 'Coroner\'s report', text: 'Strychnine, in the gin. No trace of sleeping pills in the body. The dose was taken **after midnight**.\n\nDetectives may look at this card as if it were a Case card.', replaces: '', image: { src: '', zoom: 1, x: 0, y: 0 } });
  c.epilogue = [
    'Vera Lane had reasons. She had loved Lenny once, and he swore he would ruin her record deal. The chloroform in her purse looked bad, too. But chloroform puts people to sleep; it doesn\'t lock their jaws. And her taxi left the Frostonya at 11:40, before anyone poured that last gin.',
    'Sal Moretti had reasons too. Two thousand of them. But dead men don\'t pay their debts, and Sal knew it. When Lenny died, he was losing at cards in the back of the Stag & Bull.',
    'The man with the most to lose was the one who walked in carrying a black bag. Dr. Harold Pike signed phony prescriptions for Moretti\'s men. If that came out, he would lose his licence, his good name and his freedom. Lenny found out, and he wanted $200 a week to keep quiet.',
    'That night Pike brought Lenny a fresh bottle of sleeping pills. Vera passed him on the stairs. After midnight he poured Lenny a gin laced with strychnine. When it was over he tipped the pills into his bag, left the empty bottle on the nightstand and took the poison back to his office in the Bradbury Building.',
    'Dr. Harold Pike killed Lenny Vance with rat poison, to keep his secret and his money.',
  ].join('\n\n');
  void uid; void A;
  return c;
}
