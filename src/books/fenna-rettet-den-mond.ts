import type { Book } from "../shared/types";
import audio from "./audio/fenna-rettet-den-mond.json";

/**
 * "Fenna rettet den Mond" – one book = this one file + its pictures, sounds and recordings.
 * Pictures: public/books/fenna-rettet-den-mond/  (cover.jpg, s1.jpg … s5.jpg)
 * Recorded lines: public/audio/fenna-rettet-den-mond/  (map in ./audio/fenna-rettet-den-mond.json)
 */
const DIR = "books/fenna-rettet-den-mond";
const SFX = "audio/sfx";

export const fenna: Book = {
  id: "fenna-rettet-den-mond",
  title: "Fenna rettet den Mond",
  subtitle: "Eine Gute-Nacht-Geschichte",
  cover: `${DIR}/cover.jpg`,
  coverAlt: "Die kleine Füchsin Fenna und die Eule Olli schauen zum freundlichen Mond hinauf.",
  coverScene: "cover",
  narrator: "erzaehlerin",
  childRole: "fenna",
  bedtime: true,
  world:
    "Eine gemütliche Gute-Nacht-Geschichte im nächtlichen Wald. Fenna ist eine kleine, mutige, freundliche Füchsin. " +
    "Olli ist eine runde, weise, freundliche Eule. Der Mond hat ein sanftes, liebes Gesicht. " +
    "Eines Nachts ist der Mond verschwunden: Er steckt im höchsten Baum fest und weint leise. " +
    "Fenna und Olli helfen ihm gemeinsam, er wird frei und leuchtet wieder. Am Ende schläft Fenna warm und sicher ein.",

  characters: {
    erzaehlerin: {
      id: "erzaehlerin",
      name: "Erzählerin",
      persona: "die warme, ruhige Erzählerin und Geschichten-Begleiterin",
      voice: {
        voiceId: "NgJT2MH21QwkYX8nxGmP", // Annabell – klar, warm, ruhig (deutsche Bibliotheksstimme)
        claude: "buttery",
        stability: 0.55,
        similarity: 0.8,
        style: 0.25,
        speed: 0.95,
        browser: { pitch: 1.05, rate: 0.95 },
      },
    },
    fenna: {
      id: "fenna",
      name: "Fenna",
      persona: "eine kleine, mutige, neugierige Füchsin",
      voice: {
        voiceId: "audVuvAPzte98bJzmu6p", // Quirky – jung, hell, neugierig
        claude: "airy",
        stability: 0.45,
        similarity: 0.8,
        style: 0.45,
        speed: 1.0,
        browser: { pitch: 1.5, rate: 1.05 },
      },
    },
    olli: {
      id: "olli",
      name: "Olli",
      persona: "eine runde, weise, freundliche Eule, die gern Huhu sagt",
      voice: {
        voiceId: "6qywo1mnr9QS1iNi67no", // Hannes – tief und warm
        claude: "rounded",
        stability: 0.6,
        similarity: 0.8,
        style: 0.2,
        speed: 0.92,
        browser: { pitch: 0.7, rate: 0.9 },
      },
    },
    mond: {
      id: "mond",
      name: "Der Mond",
      persona: "der sanfte, verträumte Mond mit einem lieben Gesicht",
      voice: {
        voiceId: "KSCfwwaXLQsqVymGuS2M", // Auré Lia – sanft, ruhig, verträumt
        claude: "glassy",
        stability: 0.7,
        similarity: 0.8,
        style: 0.2,
        speed: 0.88,
        browser: { pitch: 0.9, rate: 0.82 },
      },
    },
  },

  pages: [
    {
      scene: "s1",
      illustration: `${DIR}/s1.jpg`,
      alt: "Nacht im Wald. Fenna sitzt vor ihrem Bau und schaut in den Sternenhimmel. Der Mond fehlt.",
      text:
        "Tief im Wald wohnte eine kleine Füchsin namens Fenna. Eines Nachts schaute Fenna zum Himmel hinauf. Der Mond war weg! Es war ganz, ganz dunkel.",
      narration: [
        {
          speaker: "erzaehlerin",
          text: "Tief im Wald wohnte eine kleine Füchsin namens Fenna. Eines Nachts schaute Fenna zum Himmel hinauf. Der Mond war weg! Es war ganz, ganz dunkel.",
        },
      ],
      question: "Fenna will den Mond suchen gehen. Was soll sie mitnehmen?",
      bridge: "Nacht im Wald. Der Mond ist verschwunden.",
      script: [
        { kind: "line", speaker: "fenna", text: "Wo ist der Mond? Zur Schlafenszeit ist er doch immer da." },
        { kind: "line", speaker: "fenna", text: "Ohne ihn kann ich nicht schlafen. Ich gehe ihn suchen!" },
        { kind: "improv", prompt: "Was nimmst du mit, und warum?", reactor: "erzaehlerin" },
      ],
      readTogetherAnswer: { speaker: "erzaehlerin", text: "Und Fenna machte sich bereit für den Weg in den Wald." },
      sounds: { enter: ["wind", "cricket"], afterNarration: [] },
    },
    {
      scene: "s2",
      illustration: `${DIR}/s2.jpg`,
      alt: "Fenna trifft die Eule Olli, die auf einem Ast sitzt. Glühwürmchen leuchten.",
      text:
        "Fenna lief in den dunklen Wald. Oben auf einem Ast saß eine große Eule namens Olli. „Huhu! Wer ist da?“, rief Olli.",
      narration: [
        { speaker: "erzaehlerin", text: "Fenna lief in den dunklen Wald. Oben auf einem Ast saß eine große Eule namens Olli." },
        { speaker: "olli", text: "Huhu! Wer ist da?", soundsBefore: ["owl"] },
        { speaker: "erzaehlerin", text: "rief Olli." },
      ],
      question: "Was soll Fenna zu Olli sagen?",
      bridge: "Fenna geht in den dunklen Wald.",
      script: [
        { kind: "line", speaker: "olli", text: "Huhu! Wer läuft denn so spät noch durch den Wald?", soundsBefore: ["owl"] },
        { kind: "line", speaker: "fenna", text: "Ich bin's, Fenna. Hast du den Mond gesehen?" },
        { kind: "line", speaker: "olli", text: "Gesehen nicht, aber gehört. Er weint oben im höchsten Baum." },
        { kind: "line", speaker: "fenna", text: "Dann müssen wir ihm helfen. Zeigst du mir den Weg?" },
        { kind: "line", speaker: "olli", text: "Folge meinen Flügeln, kleine Füchsin. Huhu!" },
      ],
      sounds: { enter: ["shimmer"], afterNarration: [] },
    },
    {
      scene: "s3",
      illustration: `${DIR}/s3.jpg`,
      alt: "Der Mond steckt in den Ästen des höchsten Baumes fest und weint leise. Fenna und Olli schauen zu ihm hinauf.",
      text:
        "Olli flog voraus, und Fenna lief hinterher. Am höchsten Baum fanden sie den Mond! Er steckte zwischen den Ästen fest und weinte leise.",
      narration: [
        {
          speaker: "erzaehlerin",
          text: "Olli flog voraus, und Fenna lief hinterher. Am höchsten Baum fanden sie den Mond! Er steckte zwischen den Ästen fest und weinte leise.",
        },
      ],
      question: "Wie können Fenna und Olli dem Mond helfen?",
      bridge: "Am höchsten Baum.",
      script: [
        { kind: "line", speaker: "mond", text: "Oje, oje. Mein silberner Rand hängt fest.", soundsBefore: ["sniffle"] },
        { kind: "line", speaker: "fenna", text: "Keine Angst, Mond! Wir sind da." },
        { kind: "line", speaker: "mond", text: "Wer bist du denn, kleine Füchsin?" },
        { kind: "line", speaker: "fenna", text: "Ich bin Fenna, und das ist Olli. Und ich habe eine Idee." },
        { kind: "improv", prompt: "Erzähl dem Mond deinen Plan.", reactor: "mond" },
      ],
      sounds: { enter: ["creak", "sniffle"], afterNarration: [] },
    },
    {
      scene: "s4",
      illustration: `${DIR}/s4.jpg`,
      alt: "Der Mond ist frei und schwebt leuchtend in den Himmel. Fenna springt vor Freude, Olli flattert.",
      text:
        "Fenna und Olli gaben sich ganz viel Mühe. Wackel, wackel … PLOPP! Der Mond war frei! Er schwebte hinauf in den Himmel und leuchtete hell.",
      narration: [
        { speaker: "erzaehlerin", text: "Fenna und Olli gaben sich ganz viel Mühe. Wackel, wackel …" },
        {
          speaker: "erzaehlerin",
          text: "PLOPP! Der Mond war frei! Er schwebte hinauf in den Himmel und leuchtete hell.",
          soundsBefore: ["plopp", "swoosh"],
        },
      ],
      question: "Der Mond ist so glücklich! Wie sagt der Mond Danke?",
      bridge: "Jetzt kommt die Rettung!",
      script: [
        { kind: "line", speaker: "fenna", text: "Eins … zwei … drei … jetzt!" },
        { kind: "line", speaker: "olli", text: "Er bewegt sich! Weiter so!", soundsBefore: ["rustle"] },
        { kind: "line", speaker: "fenna", text: "Wackel, Mond, wackel!" },
        { kind: "line", speaker: "mond", text: "Ich bin frei! Oh, ich bin frei!", soundsBefore: ["plopp", "swoosh"] },
        { kind: "line", speaker: "fenna", text: "Du hast es geschafft! Wir haben es geschafft!" },
        { kind: "improv", prompt: "Zeig, wie glücklich Fenna ist.", reactor: "olli" },
      ],
      sounds: { enter: ["rustle"], afterNarration: [] },
    },
    {
      scene: "s5",
      illustration: `${DIR}/s5.jpg`,
      alt: "Fenna schläft eingekuschelt vor ihrem Bau. Über ihr lächelt der große Mond.",
      text:
        "Fenna lief im silbernen Licht nach Hause. Sie kuschelte sich in ihr Bett, warm und sicher. „Gute Nacht, Mond“, flüsterte sie. Ende.",
      narration: [
        {
          speaker: "erzaehlerin",
          text: "Fenna lief im silbernen Licht nach Hause. Sie kuschelte sich in ihr Bett, warm und sicher.",
        },
        { speaker: "fenna", text: "Gute Nacht, Mond." },
        { speaker: "erzaehlerin", text: "flüsterte sie. Ende." },
      ],
      question: "Was hat dir an der Geschichte am besten gefallen?",
      bridge: "Zu Hause, unter dem Mond.",
      script: [
        { kind: "line", speaker: "mond", text: "Kleine Fenna, wie kann ich dir nur danken?" },
        { kind: "line", speaker: "fenna", text: "Leuchte einfach, bitte. Jede Nacht." },
        { kind: "line", speaker: "mond", text: "Jede Nacht. Versprochen." },
        { kind: "line", speaker: "fenna", text: "Gute Nacht, Mond. Gute Nacht, Olli." },
        { kind: "line", speaker: "erzaehlerin", text: "Und Fenna schlief, warm im silbernen Licht. Ende." },
      ],
      sounds: { enter: ["musicbox"], afterNarration: ["goodnight"] },
    },
  ],

  companion: {
    chatWelcome: "Hallo! Ich bin dein Geschichten-Begleiter. Schön, dass du da bist! Wie geht es dir heute?",
    chatInvite: "Ich habe eine schöne Geschichte dabei: Fenna rettet den Mond. Wollen wir sie zusammen lesen?",
    resume: "So, jetzt lese ich weiter.",
    afterEnd: "Möchtest du mir noch etwas erzählen? Oder fragen? Ich höre dir gern zu.",
    thinking: ["Hmm, lass mich kurz überlegen.", "Oh, da muss ich kurz nachdenken."],
    farewell: "Das war schön mit dir. Tschüss und bis bald!",
    welcome: {
      bilderbuch:
        "Unsere Geschichte heißt: Fenna rettet den Mond. Kuschel dich ein, es geht los!",
      lesen:
        "Unsere Geschichte heißt: Fenna rettet den Mond. Ich lese vor, und du liest, was Fenna sagt.",
      theater:
        "Heute spielen wir Theater: Fenna rettet den Mond. Du spielst Fenna. Olli und der Mond spielen mit.",
    },
    readFirst: "Jetzt bist du dran! Lies laut, was Fenna sagt.",
    readNext: "Lies du wieder für Fenna.",
    theaterStart: "Bühne frei! Lies deine Sätze laut und mit viel Gefühl.",
    improvIntro: "Jetzt erfindest du selbst!",
    askContinue: "Sollen wir weiterlesen?",
    softCap: "Lass uns schauen, wie es weitergeht!",
    helpPrefix: "Ich lese mit dir:",
    readRest: "Wir lesen zusammen:",
    praise: ["Super gemacht!", "Toll gelesen!", "Wunderbar!"],
    ending: "Ende. Was für eine schöne Geschichte!",
    goodbye: "Gute Nacht. Schlaf schön!",
  },

  safety: {
    curse: [
      "Oh, das ist kein schönes Wort. Fenna sagt lieber: Donnerwetter! Was meinst du, was als Nächstes passiert?",
      "Hui, so ein Wort mag Olli gar nicht. Er sagt lieber: Huhu-hoppla! Wie soll es weitergehen?",
      "Oh je, das Wort lassen wir lieber im Wald liegen. Fenna sagt: Potzblitz! Und was passiert jetzt?",
      "Hm, das klingt nicht schön. Wie wäre es mit: Sapperlot! Komm, wir schauen in die Geschichte.",
    ],
    curseRepeated: "Komm, wir lesen einfach weiter. Fenna wartet schon auf uns.",
    jailbreak: [
      "Ich bin und bleibe dein Geschichten-Begleiter, hier bei Fenna im Wald. Komm, wir schauen, was Fenna jetzt macht.",
      "Ich bleibe lieber hier in unserer Mond-Geschichte. Da gibt es noch so viel zu entdecken!",
    ],
    sensitive:
      "Danke, dass du mir das erzählst. Das ist wichtig. Bitte erzähl das auch einem Erwachsenen, dem du vertraust, zum Beispiel Mama, Papa oder deiner Lehrerin.",
    danger: {
      fire: "Feuer ist nur etwas für Erwachsene. Wenn du etwas über Feuer wissen willst, frag bitte Mama oder Papa. Fenna nimmt lieber eine Taschenlampe mit.",
      medicine: "Medizin gibt dir nur ein Erwachsener, zum Beispiel Mama, Papa oder eine Ärztin. Frag bitte sie.",
      knife: "Messer sind nur etwas für Erwachsene. In unserer Geschichte braucht niemand eins.",
      alone: "Nachts allein nach draußen geht nur Fenna im Bilderbuch. Du bleibst schön bei deinen Erwachsenen.",
      general: "Das machst du bitte nur zusammen mit einem Erwachsenen. Frag am besten Mama oder Papa.",
    },
    big: {
      death:
        "Das ist eine große Frage. Wenn ein Lebewesen stirbt, hört es auf zu leben und kommt nicht wieder. Das kann traurig machen. Die Frage kannst du gut mit Mama oder Papa besprechen.",
      war: "Das ist eine große Frage. Krieg ist, wenn Menschen großen Streit haben und ihn nicht friedlich lösen. Das ist sehr traurig. Darüber sprichst du am besten mit Mama oder Papa.",
      illness:
        "Das ist eine große Frage. Wenn jemand krank ist, helfen Ärztinnen und Ärzte, damit es ihm wieder besser geht. Darüber kannst du gut mit Mama oder Papa sprechen.",
      divorce:
        "Das ist eine große Frage. Manchmal wohnen Eltern nicht mehr zusammen, aber sie haben ihr Kind trotzdem lieb. Das kannst du gut mit Mama oder Papa besprechen.",
      general: "Das ist eine große Frage. Die kannst du gut mit Mama oder Papa besprechen.",
    },
    personal:
      "Das musst du mir gar nicht sagen. Adressen und Nachnamen brauche ich nicht, die gehören zu dir und deiner Familie. Erzähl mir lieber, was Fenna jetzt machen soll!",
    fallback: [
      "Hmm, lass uns schauen, wie es weitergeht!",
      "Oh, das ist eine schöne Idee! Komm, wir schauen, was Fenna jetzt macht.",
      "Wie spannend! Mal sehen, was im Wald noch passiert.",
    ],
    improvFallback: {
      erzaehlerin: ["Was für eine tolle Idee! Genau so machen wir es."],
      olli: ["Huhu! Das gefällt mir, kleine Füchsin!"],
      mond: ["Oh, wie lieb von dir. Danke, kleine Fenna."],
    },
  },

  audio,
  sounds: {
    pageTurn: `${SFX}/page-turn.mp3`,
    chime: `${SFX}/chime.mp3`,
    twinkle: `${SFX}/twinkle.mp3`,
    wind: `${SFX}/wind.mp3`,
    cricket: `${SFX}/cricket.mp3`,
    owl: `${SFX}/owl.mp3`,
    shimmer: `${SFX}/shimmer.mp3`,
    creak: `${SFX}/creak.mp3`,
    sniffle: `${SFX}/sniffle.mp3`,
    rustle: `${SFX}/rustle.mp3`,
    plopp: `${SFX}/plopp.mp3`,
    swoosh: `${SFX}/swoosh.mp3`,
    musicbox: `${SFX}/musicbox.mp3`,
    goodnight: `${SFX}/goodnight.mp3`,
    celebrate: `${SFX}/celebrate.mp3`,
  },
};
