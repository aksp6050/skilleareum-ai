// Onboarding question banks (bilingual) and archetype computation.
// NOTE: the user never sees the words "VARK", "CSP", or "psychometric" —
// those names exist only in code. UI copy calls them "how you learn" and
// "how you think".

export type VarkKey = "V" | "A" | "R" | "K";
export type CspKey = "analytical" | "intuitive" | "exploratory" | "sequential";

type QOption<T extends string> = { label: string; labelEs: string; maps: T };
export type ObQuestion<T extends string> = { q: string; qEs: string; options: QOption<T>[] };

export const VARK_QUESTIONS: ObQuestion<VarkKey>[] = [
  {
    q: "When learning a new app, I prefer to…",
    qEs: "Cuando aprendo una nueva aplicación, prefiero…",
    options: [
      { label: "Watch a video of someone using it", labelEs: "Ver un video de alguien usándola", maps: "V" },
      { label: "Have someone explain it to me", labelEs: "Que alguien me la explique", maps: "A" },
      { label: "Read the instructions", labelEs: "Leer las instrucciones", maps: "R" },
      { label: "Just try it and see what happens", labelEs: "Probarla y ver qué pasa", maps: "K" },
    ],
  },
  {
    q: "To remember directions to a new place, I…",
    qEs: "Para recordar cómo llegar a un lugar nuevo, yo…",
    options: [
      { label: "Picture the map in my head", labelEs: "Imagino el mapa en mi cabeza", maps: "V" },
      { label: "Repeat the steps out loud", labelEs: "Repito los pasos en voz alta", maps: "A" },
      { label: "Write the steps down", labelEs: "Escribo los pasos", maps: "R" },
      { label: "Walk the route once to learn it", labelEs: "Recorro la ruta una vez para aprenderla", maps: "K" },
    ],
  },
  {
    q: "My favorite kind of lesson includes…",
    qEs: "Mi tipo de clase favorita incluye…",
    options: [
      { label: "Diagrams, charts, and pictures", labelEs: "Diagramas, gráficos e imágenes", maps: "V" },
      { label: "Discussion and stories", labelEs: "Conversación e historias", maps: "A" },
      { label: "Clear written notes", labelEs: "Apuntes escritos y claros", maps: "R" },
      { label: "Hands-on exercises", labelEs: "Ejercicios prácticos", maps: "K" },
    ],
  },
  {
    q: "When I cook something new, I…",
    qEs: "Cuando cocino algo nuevo, yo…",
    options: [
      { label: "Look at photos of each step", labelEs: "Miro fotos de cada paso", maps: "V" },
      { label: "Ask someone to talk me through it", labelEs: "Pido que me lo expliquen mientras cocino", maps: "A" },
      { label: "Follow the written recipe closely", labelEs: "Sigo la receta escrita al pie de la letra", maps: "R" },
      { label: "Taste and adjust as I go", labelEs: "Pruebo y ajusto sobre la marcha", maps: "K" },
    ],
  },
  {
    q: "If I have to explain an idea, I usually…",
    qEs: "Si tengo que explicar una idea, normalmente…",
    options: [
      { label: "Draw a quick sketch", labelEs: "Hago un dibujo rápido", maps: "V" },
      { label: "Talk it through with examples", labelEs: "La explico hablando con ejemplos", maps: "A" },
      { label: "Write a short summary", labelEs: "Escribo un resumen corto", maps: "R" },
      { label: "Show it with a demonstration", labelEs: "La muestro con una demostración", maps: "K" },
    ],
  },
  {
    q: "What helps me focus when studying?",
    qEs: "¿Qué me ayuda a concentrarme al estudiar?",
    options: [
      { label: "Color-coded notes and highlights", labelEs: "Notas con colores y resaltados", maps: "V" },
      { label: "Listening to explanations or podcasts", labelEs: "Escuchar explicaciones o pódcasts", maps: "A" },
      { label: "Reading and rewriting key points", labelEs: "Leer y reescribir los puntos clave", maps: "R" },
      { label: "Taking breaks to practice what I read", labelEs: "Pausas para practicar lo que leo", maps: "K" },
    ],
  },
  {
    q: "I remember people best by their…",
    qEs: "Recuerdo mejor a las personas por su…",
    options: [
      { label: "Face", labelEs: "Rostro", maps: "V" },
      { label: "Voice", labelEs: "Voz", maps: "A" },
      { label: "Name (written down)", labelEs: "Nombre (escrito)", maps: "R" },
      { label: "What we did together", labelEs: "Lo que hicimos juntos", maps: "K" },
    ],
  },
  {
    q: "When assembling furniture, I…",
    qEs: "Al armar un mueble, yo…",
    options: [
      { label: "Study the pictures in the manual", labelEs: "Estudio los dibujos del manual", maps: "V" },
      { label: "Prefer a video with narration", labelEs: "Prefiero un video con narración", maps: "A" },
      { label: "Read every written step first", labelEs: "Leo cada paso escrito primero", maps: "R" },
      { label: "Start building and figure it out", labelEs: "Empiezo a armar y lo resuelvo", maps: "K" },
    ],
  },
];

export const CSP_QUESTIONS: ObQuestion<CspKey>[] = [
  {
    q: "When facing a big task, my first move is to…",
    qEs: "Ante una tarea grande, mi primer paso es…",
    options: [
      { label: "Break it into logical parts", labelEs: "Dividirla en partes lógicas", maps: "analytical" },
      { label: "Go with my gut feeling about where to start", labelEs: "Seguir mi intuición sobre dónde empezar", maps: "intuitive" },
      { label: "Explore different angles before choosing", labelEs: "Explorar distintos ángulos antes de elegir", maps: "exploratory" },
      { label: "Make an ordered checklist", labelEs: "Hacer una lista ordenada de pasos", maps: "sequential" },
    ],
  },
  {
    q: "I make my best decisions when I…",
    qEs: "Tomo mis mejores decisiones cuando…",
    options: [
      { label: "Compare the options with facts", labelEs: "Comparo las opciones con datos", maps: "analytical" },
      { label: "Trust my first impression", labelEs: "Confío en mi primera impresión", maps: "intuitive" },
      { label: "Try a little of each option", labelEs: "Pruebo un poco de cada opción", maps: "exploratory" },
      { label: "Follow a proven process", labelEs: "Sigo un proceso comprobado", maps: "sequential" },
    ],
  },
  {
    q: "A puzzle is most fun for me when…",
    qEs: "Un acertijo me divierte más cuando…",
    options: [
      { label: "I can deduce the answer logically", labelEs: "Puedo deducir la respuesta con lógica", maps: "analytical" },
      { label: "The answer suddenly clicks", labelEs: "La respuesta aparece de golpe", maps: "intuitive" },
      { label: "There are many paths to try", labelEs: "Hay muchos caminos por probar", maps: "exploratory" },
      { label: "Each step builds on the last", labelEs: "Cada paso se apoya en el anterior", maps: "sequential" },
    ],
  },
  {
    q: "When plans change suddenly, I…",
    qEs: "Cuando los planes cambian de repente, yo…",
    options: [
      { label: "Re-evaluate the options carefully", labelEs: "Reevalúo las opciones con cuidado", maps: "analytical" },
      { label: "Adapt quickly without overthinking", labelEs: "Me adapto rápido sin pensarlo demasiado", maps: "intuitive" },
      { label: "Get curious about the new possibilities", labelEs: "Siento curiosidad por las nuevas posibilidades", maps: "exploratory" },
      { label: "Rebuild my plan step by step", labelEs: "Rehago mi plan paso a paso", maps: "sequential" },
    ],
  },
  {
    q: "In a group project, I'm the one who…",
    qEs: "En un proyecto grupal, soy quien…",
    options: [
      { label: "Checks the details and finds errors", labelEs: "Revisa los detalles y encuentra errores", maps: "analytical" },
      { label: "Senses what the team needs next", labelEs: "Percibe qué necesita el equipo", maps: "intuitive" },
      { label: "Brings unexpected new ideas", labelEs: "Aporta ideas nuevas e inesperadas", maps: "exploratory" },
      { label: "Keeps everyone on schedule", labelEs: "Mantiene a todos en el cronograma", maps: "sequential" },
    ],
  },
  {
    q: "I learn a new game best by…",
    qEs: "Aprendo mejor un juego nuevo…",
    options: [
      { label: "Understanding the rules deeply first", labelEs: "Entendiendo bien las reglas primero", maps: "analytical" },
      { label: "Playing and feeling it out", labelEs: "Jugando y dejándome llevar", maps: "intuitive" },
      { label: "Experimenting with odd strategies", labelEs: "Experimentando con estrategias raras", maps: "exploratory" },
      { label: "Following a beginner's guide in order", labelEs: "Siguiendo una guía para principiantes en orden", maps: "sequential" },
    ],
  },
  {
    q: "My desk / workspace is usually…",
    qEs: "Mi escritorio o espacio de trabajo suele estar…",
    options: [
      { label: "Organized by category", labelEs: "Organizado por categorías", maps: "analytical" },
      { label: "Organized by feel — I know where things are", labelEs: "Organizado a mi manera: sé dónde está todo", maps: "intuitive" },
      { label: "Full of works-in-progress", labelEs: "Lleno de proyectos en curso", maps: "exploratory" },
      { label: "Tidy, with a place for everything", labelEs: "Ordenado, con un lugar para cada cosa", maps: "sequential" },
    ],
  },
  {
    q: "When something breaks, I…",
    qEs: "Cuando algo se descompone, yo…",
    options: [
      { label: "Diagnose the cause before touching it", labelEs: "Diagnostico la causa antes de tocarlo", maps: "analytical" },
      { label: "Have a hunch what's wrong and test it", labelEs: "Tengo una corazonada y la pruebo", maps: "intuitive" },
      { label: "Poke around until I find something", labelEs: "Reviso todo hasta encontrar algo", maps: "exploratory" },
      { label: "Follow a troubleshooting checklist", labelEs: "Sigo una lista de verificación", maps: "sequential" },
    ],
  },
];

// ---- Archetype: VARK (4) x CSP (4) x knowledge tier (4) = 64 combinations ----

const STYLE_WORD: Record<VarkKey, { en: string; es: string }> = {
  V: { en: "Visual", es: "Visual" },
  A: { en: "Audio", es: "Auditivo" },
  R: { en: "Reading", es: "Lector" },
  K: { en: "Hands-on", es: "Práctico" },
};
const THINK_WORD: Record<CspKey, { en: string; es: string }> = {
  analytical: { en: "Analytical", es: "Analítico" },
  intuitive: { en: "Intuitive", es: "Intuitivo" },
  exploratory: { en: "Exploratory", es: "Explorador" },
  sequential: { en: "Step-by-step", es: "Metódico" },
};
const TIER_WORD = [
  { en: "Newcomer", es: "Principiante" }, // 0-24
  { en: "Explorer", es: "Descubridor" }, // 25-49
  { en: "Builder", es: "Constructor" }, // 50-74
  { en: "Trailblazer", es: "Pionero" }, // 75-100
];

export function knowledgeTier(scorePct: number): number {
  return scorePct >= 75 ? 3 : scorePct >= 50 ? 2 : scorePct >= 25 ? 1 : 0;
}

export function computeArchetype(
  vark: VarkKey,
  cspDominant: CspKey,
  scorePct: number
): { en: string; es: string } {
  const tier = knowledgeTier(scorePct);
  return {
    en: `${STYLE_WORD[vark].en}-${THINK_WORD[cspDominant].en} ${TIER_WORD[tier].en}`,
    es: `${TIER_WORD[tier].es} ${STYLE_WORD[vark].es}-${THINK_WORD[cspDominant].es}`,
  };
}

export function dominantKey<T extends string>(tally: Record<string, number>): T {
  let best: string = Object.keys(tally)[0];
  for (const [k, v] of Object.entries(tally)) {
    if (v > (tally[best] ?? 0)) best = k;
  }
  return best as T;
}
