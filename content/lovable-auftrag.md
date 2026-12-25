Rebuild the experience of this app as a short-story test version that parents and children open from ONE public link on their own phone or tablet. Keep everything that already works: the companion face (idle, talking, listening, thinking, happy, sleepy), the child-safety layer (bad-word filter + masking, moderation, sensitive-topic pause screen with "Nummer gegen Kummer 116 111", AI-answer checks with safe fallback lines), the parent gate and the test/parent area with session log and export, and the ElevenLabs voices. All UI and speech in German. App name stays in one config value.

WHY: In user interviews parents said stories must be VERY short so children can jump from one story to the next, like Instagram Reels. Attention spans are short. The old intro was slow and boring, and the three age groups felt the same.

1. START (fast)
- No long explanation. One screen with three big, colourful age cards: "4–6", "7–10", "11–12" (plus small parent icon).
- After tapping a card the companion says ONE short, lively line (max 8 words), e.g. "Hey! Los geht's mit Geschichten!" Then the first story starts at once.
- Voice speed slightly faster than normal (about 1.1), energetic and warm, never slow.

2. REELS FEED
- Full-screen vertical cards, one story per card. Swipe up = next story, swipe down = previous. Also a big "Nächste Geschichte" arrow button. Small progress dots for the 4 pictures of the current story.
- Each story has exactly 4 pictures and lasts about 1 minute. Pictures change with a soft slide; the picture fills most of the screen.
- After the last picture: short celebration sparkle, then the next story starts automatically after 3 seconds (or on swipe).
- 4 stories for now (data-driven, one file per story, easy to add more). Texts are in the attached content below.

3. AGE GROUPS (must clearly feel different)
- 4–6 "Bilder-Geschichten": ONLY pictures, no text on screen at all. Per picture the companion asks one very short question ("Was siehst du?" style, given in the content). The child talks; the companion answers in max 15 words, warmly, using the child's words. At the end the companion retells THE CHILD'S OWN story from what the child said, in 3–4 very short sentences, then praises: "Das war deine Geschichte!"
- 7–10 "Lesen": picture on top, 1–2 medium-length sentences below in a big reading font (about 24 px). The companion reads them. On one picture per story the child reads a highlighted sentence aloud; words light up as they are recognised; wait patiently (up to 6 s between words, help only after 10 s of silence: "Ich lese mit dir:" + next words). One question at the end of the story, short answer, then next story.
- 11–12 "Kurz & Theater": picture as background, very short sentences shown like a script (speaker name + line, 3–6 words). Narrator and other characters speak immediately in their own voices; the child speaks one role (given in the content), its lines highlighted. One improvisation moment at the end: the child invents a line, the character answers in role with one short line.

4. TALK ANY TIME (voice-first)
- After the first tap the microphone listens automatically whenever the child is expected to speak (Web Speech API, de-DE, webkit fallback; must work in Chrome, Android, and iOS Safari). Soft chime before listening, live transcript under the companion (bad words masked).
- Tapping the companion at ANY moment stops its voice and listens: the child can ask anything, the companion answers briefly, then continues where it stopped.
- Never listen while audio plays. Typed input only if the browser has no speech recognition.
- The companion asks at most ONE question per picture. No "Ich muss überlegen" filler; show the thinking face instead.

5. AI (Lovable AI)
- Answers as JSON {antwort, fertig}. Max words: 4–6 → 15, 7–10 → 25, 11–12 → 20. Simple, warm, playful German, short sentences, no emoji or stage directions.
- Send the whole session history (all stories so far) so the companion remembers what the child said.
- Every answer passes the existing safety checks before it is spoken; on any doubt or timeout use a pre-written safe line.

6. VOICES (ElevenLabs connector)
- Narrator/companion: warm, lively female. Fenna: young, bright. Olli: soft, kind, slightly deep. Moon/Star: gentle, dreamy. Frog, Hedgehog, Snail: friendly, distinct. Keep voice IDs in the story data.
- Pre-generate and store all fixed lines (story sentences, picture questions, start line, praise, fallback lines) with eleven_multilingual_v2 so they play instantly; live answers with the flash model. Browser voice only as last fallback. Note: the ElevenLabs account is on the Free plan (limited credits); record fixed lines once and reuse them.

7. PICTURES
- Story 1 reuses the existing Fenna illustrations (pictures 1–4 of the current book).
- Generate the 12 new pictures for stories 2–4 in EXACTLY the same painted style: soft watercolour/gouache children's picture book, warm night or soft morning palette, paper texture, no text in the image, nothing scary. Same character design for Fenna (small orange fox girl, white chest and tail tip, big kind eyes) and Olli (round brown owl, big eyes, ear tufts).

8. TEST LINK
- Publish the app so it opens from one public link without login. Start screen shows a one-line privacy note for parents with a link to the existing parent info.

CONTENT (all stories, per age group):
# Kurzgeschichten für den Test (wie Reels: kurz, wischen, nächste Geschichte)

Vier Geschichten-Welten. Jede hat **4 Bilder**. Die Bilder sind für alle Altersgruppen gleich,
nur der Umgang damit ist je nach Alter anders:

- **4–6 Jahre · Bilder-Geschichten:** nur Bilder, kein Text. Das Kind erzählt selbst, der Begleiter fragt kurz und erzählt am Ende die Geschichte des Kindes nach.
- **7–10 Jahre · Lesen:** mittellange Sätze (etwa 8–14 Wörter), 1–2 Sätze pro Bild. Das Kind liest einen Satz selbst.
- **11–12 Jahre · Kurz & Theater:** kurze Sätze (3–6 Wörter), wie ein Skript. Das Kind spricht eine Rolle.

Eine Geschichte dauert etwa 1 Minute. Danach: nach oben wischen → nächste Geschichte.

Stil aller Bilder: gemaltes Kinderbuch, weiche Aquarell-/Gouache-Optik, warme Nachtfarben
(Dunkelblau, Lavendel, Mondgelb), Papierstruktur, kein Text im Bild, nichts Gruseliges.
Figuren immer gleich: **Fenna** (kleine orange Füchsin, weiße Brust und Schwanzspitze, große freundliche Augen),
**Olli** (runde braune Eule, große Augen, Federohren), **der Mond** (freundliches Gesicht).

---

## Geschichte 1 · Fenna rettet den Mond  (vorhandene Bilder aus dem Lovable-Projekt)

Bilder: 1 Wald ohne Mond, Fenna schaut hoch · 2 Fenna trifft Olli auf dem Ast · 3 Mond hängt im Baum fest · 4 Mond ist frei, Fenna springt vor Freude

**4–6 (nur Bilder) – Fragen des Begleiters, je Bild höchstens eine:**
1. „Schau mal! Was fehlt am Himmel?"
2. „Wen trifft Fenna da?"
3. „Oh! Was ist mit dem Mond passiert?"
4. „Wie geht es aus?"
Ende: Begleiter erzählt die Geschichte mit den Ideen des Kindes in 3–4 kurzen Sätzen nach.

**7–10 (mittellange Sätze):**
1. Eines Nachts schaute die kleine Füchsin Fenna zum Himmel hinauf. Der Mond war verschwunden!
2. Im dunklen Wald saß die Eule Olli auf einem Ast. „Ich weiß, wo der Mond ist“, sagte sie leise.
3. Der Mond steckte zwischen den Ästen des höchsten Baumes fest und weinte.
4. Fenna und Olli zogen und wackelten, bis der Mond frei war. Nun leuchtete er wieder hell.
Kind liest: **„Keine Angst, Mond! Wir helfen dir.“** (Bild 3)
Frage am Ende: „Wie hättest du dem Mond geholfen?“

**11–12 (kurze Sätze, Skript):**
1. Erzählerin: Nacht. Kein Mond. · Fenna: Wo ist er hin?
2. Olli: Huhu! Ich weiß es. · Fenna: Zeig mir den Weg!
3. Mond: Ich stecke fest. · Fenna: Halt durch, Mond!
4. Erzählerin: Wackel. Wackel. Plopp! · Mond: Ich bin frei! · Fenna: Wir haben es geschafft!
Kind spricht: **Fenna**. Improvisation am Ende: „Was sagt Fenna jetzt zum Mond?“

---

## Geschichte 2 · Olli und der rote Ballon

Bilder: 1 Olli findet einen roten Ballon, der an einem Ast hängt · 2 der Ballon hebt Olli hoch in die Luft · 3 Olli schwebt über den Wald, Fenna winkt von unten · 4 der Ballon landet sanft auf einer Blumenwiese, Fenna und Olli umarmen sich

**4–6 (nur Bilder):**
1. „Was hat Olli da gefunden?"
2. „Huch! Was passiert mit Olli?"
3. „Wer winkt da unten?"
4. „Wo landet Olli?"

**7–10 (mittellange Sätze):**
1. Am Morgen fand die Eule Olli einen roten Ballon, der an einem Ast hing.
2. Olli hielt die Schnur fest, und plötzlich flog er mit dem Ballon nach oben.
3. Unten im Wald winkte Fenna und rief: „Olli, wohin fliegst du denn?“
4. Der Ballon landete sanft auf einer Blumenwiese, und die Freunde lachten zusammen.
Kind liest: **„Olli, wohin fliegst du denn?“** (Bild 3)
Frage am Ende: „Wohin würdest du mit einem Ballon fliegen?“

**11–12 (kurze Sätze, Skript):**
1. Olli: Ein roter Ballon! · Erzählerin: Olli zieht. Und hebt ab.
2. Olli: Hilfe! Ich fliege!
3. Fenna: Olli! Halt dich fest! · Olli: Das ist toll hier oben!
4. Erzählerin: Sanft. Ganz sanft. Landung. · Fenna: Nächstes Mal fliege ich mit!
Kind spricht: **Fenna**. Improvisation: „Was ruft Fenna nach oben?“

---

## Geschichte 3 · Der verlorene Stern

Bilder: 1 ein kleiner Stern fällt nachts in einen Teich · 2 Fenna und ein Frosch sehen ihn im Wasser leuchten · 3 sie bauen ein Boot aus einem großen Blatt und holen den Stern · 4 Olli trägt den Stern zurück in den Himmel, er funkelt

**4–6 (nur Bilder):**
1. „Was fällt da vom Himmel?"
2. „Wer schaut ins Wasser?"
3. „Was bauen die beiden?"
4. „Wohin bringt Olli den Stern?"

**7–10 (mittellange Sätze):**
1. In einer klaren Nacht fiel ein kleiner Stern mit einem Platsch in den Teich.
2. Fenna und der Frosch sahen ihn unter Wasser leuchten, ganz golden und warm.
3. Aus einem großen Seerosenblatt bauten sie ein Boot und holten den Stern heraus.
4. Olli trug den Stern zurück in den Himmel, und dort funkelte er vor Freude.
Kind liest: **„Komm, wir bauen ein Boot!“** (Bild 3)
Frage am Ende: „Was würdest du dir von einem Stern wünschen?“

**11–12 (kurze Sätze, Skript):**
1. Erzählerin: Ein Stern fällt. Platsch!
2. Frosch: Da leuchtet was! · Fenna: Ein Stern im Teich!
3. Fenna: Wir brauchen ein Boot. · Frosch: Nimm das Blatt!
4. Olli: Ich bringe ihn heim. · Stern: Danke, ihr Lieben!
Kind spricht: **Fenna**. Improvisation: „Was wünscht sich Fenna vom Stern?“

---

## Geschichte 4 · Das Schneckenrennen

Bilder: 1 eine Schnecke und ein Igel stehen an einer Startlinie aus Blättern · 2 es regnet, der Igel rollt sich ein · 3 die Schnecke kriecht langsam weiter durch den Regen · 4 am Ziel teilen beide einen Pilz als Regenschirm

**4–6 (nur Bilder):**
1. „Wer steht da am Start?"
2. „Oh, was passiert jetzt?"
3. „Wer kommt weiter?"
4. „Wie geht das Rennen aus?"

**7–10 (mittellange Sätze):**
1. Die Schnecke und der Igel wollten wissen, wer schneller zum großen Pilz kommt.
2. Doch plötzlich fing es an zu regnen, und der Igel rollte sich ganz fest ein.
3. Die Schnecke mochte den Regen und kroch langsam, aber fröhlich weiter.
4. Am Pilz warteten beide zusammen, bis die Sonne wieder schien.
Kind liest: **„Langsam ist auch schön!“** (Bild 3)
Frage am Ende: „Bist du lieber schnell oder langsam?“

**11–12 (kurze Sätze, Skript):**
1. Igel: Ich bin schneller! · Schnecke: Wir werden sehen.
2. Erzählerin: Los! Und dann: Regen. · Igel: Iiih, nass!
3. Schnecke: Ich mag Regen. Weiter geht's!
4. Igel: Du hast gewonnen. · Schnecke: Komm unter meinen Pilz!
Kind spricht: **Schnecke**. Improvisation: „Was sagt die Schnecke zum Igel?“
