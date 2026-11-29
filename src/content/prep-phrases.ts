/**
 * German phrases a child can listen to before a first visit ("Bereit fürs erste Mal").
 * The German text is the content (what the child will hear and say in Köln), so it is the same
 * in every UI language; the meaning is translated in messages (`prep.phrase.<id>`).
 */
export const PREP_PHRASES = {
  hello: "Hallo, ich heiße …",
  new: "Ich bin heute zum ersten Mal hier.",
  toilet: "Darf ich bitte auf die Toilette?",
  help: "Kannst du mir bitte helfen?",
  notUnderstood: "Ich habe das nicht verstanden.",
  slowly: "Kannst du das bitte noch einmal langsam sagen?",
  drink: "Ich habe Durst.",
  hurt: "Mir tut etwas weh.",
  pause: "Ich brauche eine kleine Pause.",
  cantSwim: "Ich kann noch nicht schwimmen.",
  cold: "Mir ist kalt.",
  turn: "Darf ich auch mal?",
  look: "Darf ich das anfassen?",
  mama: "Wann kommt meine Mama oder mein Papa?",
  bye: "Tschüss, bis zum nächsten Mal!",
} as const;

export type PrepPhraseId = keyof typeof PREP_PHRASES;
