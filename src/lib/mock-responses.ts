// Canned agent responses used when AI_MOCK_MODE=true or the daily budget cap
// is reached. Keyed by agent/mock key. Keeps the whole app usable at zero cost.
import type { CallClaudeOpts } from "./anthropic";

type MockFn = (opts: CallClaudeOpts) => string;

function userObj(opts: CallClaudeOpts): Record<string, unknown> {
  if (typeof opts.user === "object" && opts.user !== null) {
    return opts.user as Record<string, unknown>;
  }
  try {
    return JSON.parse(opts.user as string);
  } catch {
    return {};
  }
}

function isSpanish(opts: CallClaudeOpts): boolean {
  const u = userObj(opts) as { learner?: { lang?: string } };
  return u.learner?.lang === "es" || opts.system.includes("ONLY in Spanish");
}

const MOCKS: Record<string, MockFn> = {
  "mentor-daily-briefing": (o) =>
    JSON.stringify(
      isSpanish(o)
        ? {
            message:
              "¡Buenos días! Ayer mostraste un avance constante y hoy seguimos con buen impulso. Imagina tu camino de hoy como un mapa con tres paradas claras. Concéntrate en los conceptos básicos antes de pasar a las herramientas. Tu racha sigue viva — ¡a por el día de hoy!",
            focusAreas: ["Conceptos del día", "Práctica con herramientas"],
            routeNote: "Sigues en la ruta normal: avance sólido y constante.",
          }
        : {
            message:
              "Good morning! Yesterday showed steady momentum, and today builds right on top of it. Picture today's path as a map with three clear stops. Lock in the core concepts first, then move to the tools. Your streak is alive — let's take today!",
            focusAreas: ["Today's core concepts", "Hands-on tool practice"],
            routeNote: "You're on the normal route: solid, steady progress.",
          }
    ),
  "mentor-hint": (o) =>
    isSpanish(o)
      ? "Piensa en qué problema resuelve este concepto antes de mirar las opciones. Imagina el flujo como un diagrama simple de entrada y salida. Vuelve a leer la pregunta con esa imagen en mente."
      : "Think about what problem this concept solves before looking at the options. Picture the flow as a simple input-to-output diagram. Re-read the question with that image in mind.",
  "mentor-guidance": (o) =>
    isSpanish(o)
      ? "Vas muy bien — tu constancia se nota en cada sesión. Cada actividad que completas fortalece tu base de IA un poco más. Mantén el ritmo de hoy y no te saltes la evaluación final. Tu próximo paso: termina la siguiente actividad de la lista."
      : "You're doing great — your consistency shows in every session. Each activity you finish makes your AI foundation a little stronger. Keep today's rhythm going and don't skip the final check. Your next step: finish the next activity on your list.",
  "mentor-weekly": (o) =>
    JSON.stringify(
      isSpanish(o)
        ? {
            summary:
              "Esta semana construiste una base sólida. Tu comprensión de los conceptos centrales creció de forma visible. Las actividades con herramientas mostraron tu lado práctico. Hubo un punto débil en los términos técnicos, pero nada que no se pueda reforzar. La próxima semana subimos un nivel.",
            masteryByTopic: { "Fundamentos de IA": "proficient", "Herramientas de IA": "developing" },
            gaps: ["Vocabulario técnico", "Velocidad de respuesta"],
            readinessRating: 78,
            nextWeekPreview: "La próxima semana exploramos el aprendizaje automático con ejemplos prácticos.",
          }
        : {
            summary:
              "This week you built a solid foundation. Your grasp of the core concepts visibly grew. The tool activities showed your hands-on side. There was one soft spot around technical terms, but nothing a little reinforcement won't fix. Next week we level up.",
            masteryByTopic: { "AI Foundations": "proficient", "AI Tools": "developing" },
            gaps: ["Technical vocabulary", "Recall speed"],
            readinessRating: 78,
            nextWeekPreview: "Next week we explore machine learning with hands-on examples.",
          }
    ),
  "mentor-coach": (o) =>
    JSON.stringify(
      isSpanish(o)
        ? {
            tips: [
              "Lee cada pregunta dos veces — las respuestas trampa se parecen a las correctas.",
              "Usa la eliminación: descarta primero las opciones claramente incorrectas.",
              "Dibuja mentalmente el concepto antes de elegir tu respuesta.",
              "En las definiciones, busca el mecanismo, no solo el resultado.",
              "No cambies tu respuesta sin una razón concreta.",
            ],
            encouragement: "Respira hondo — ya hiciste el trabajo duro hoy. Esta evaluación solo confirma lo que aprendiste.",
          }
        : {
            tips: [
              "Read each question twice — trick answers closely mirror correct ones.",
              "Use elimination: rule out clearly wrong options first.",
              "Mentally sketch the concept before picking your answer.",
              "For definitions, look for the mechanism, not just the outcome.",
              "Don't change your answer without a concrete reason.",
            ],
            encouragement: "Take a breath — you already did the hard work today. This check just confirms what you learned.",
          }
    ),
  assessment: () =>
    JSON.stringify({
      topic: "Today's concepts",
      difficulty: "mixed",
      questions: [
        {
          question: "What does AI stand for?",
          options: ["Artificial Intelligence", "Automatic Internet", "Advanced Integration", "Applied Innovation"],
          correct: 0,
          area: "AI Foundations",
        },
        {
          question: "Which of these is an example of machine learning?",
          options: [
            "A spam filter that improves from examples",
            "A calculator adding two numbers",
            "A clock showing the time",
            "A light switch turning on",
          ],
          correct: 0,
          area: "Machine Learning",
        },
        {
          question: "What is a 'prompt' when using an AI assistant?",
          options: [
            "The instruction or question you give the AI",
            "The AI's power button",
            "A type of computer chip",
            "An error message",
          ],
          correct: 0,
          area: "Prompting",
        },
        {
          question: "Why do AI systems need training data?",
          options: [
            "They learn patterns from examples",
            "To use more electricity",
            "To slow them down",
            "Data is only for storage",
          ],
          correct: 0,
          area: "Machine Learning",
        },
        {
          question: "Which is a responsible way to use AI?",
          options: [
            "Double-checking important AI answers",
            "Trusting everything it says blindly",
            "Sharing private data freely",
            "Hiding that AI was used in your work",
          ],
          correct: 0,
          area: "AI Ethics",
        },
        {
          question: "What is an AI 'hallucination'?",
          options: [
            "When AI confidently states something false",
            "When AI dreams at night",
            "A type of screen glitch",
            "A computer virus",
          ],
          correct: 0,
          area: "AI Limitations",
        },
        {
          question: "What does an image-generation AI do?",
          options: [
            "Creates pictures from text descriptions",
            "Prints photographs",
            "Repairs broken cameras",
            "Scans old documents only",
          ],
          correct: 0,
          area: "AI Tools",
        },
        {
          question: "Which best describes an AI agent?",
          options: [
            "Software that plans and acts toward a goal",
            "A human salesperson",
            "A web browser tab",
            "A keyboard shortcut",
          ],
          correct: 0,
          area: "Agentic AI",
        },
        {
          question: "What is a chatbot?",
          options: [
            "A program that converses in natural language",
            "A robot vacuum",
            "An email server",
            "A spreadsheet formula",
          ],
          correct: 0,
          area: "AI Foundations",
        },
        {
          question: "Why review AI output before publishing it?",
          options: [
            "AI can make mistakes that need human checking",
            "It is illegal not to",
            "AI output disappears otherwise",
            "Reviewing makes the AI smarter",
          ],
          correct: 0,
          area: "AI Ethics",
        },
      ],
    }),
  "assessment-weakareas": () =>
    JSON.stringify({ weakAreas: ["Technical vocabulary"], note: "Mostly solid — one area to reinforce." }),
  badge: () =>
    JSON.stringify({
      message: "Outstanding consistency! This badge marks real, measured progress — wear it proudly.",
    }),
  news: () =>
    JSON.stringify({
      headline: "AI assistants are becoming everyday work partners",
      body: "Across industries, teams now use AI assistants for drafting, research, and planning. The biggest gains come to people who learn to direct AI clearly — exactly the skill you are building this week.",
      date: new Date().toISOString().slice(0, 10),
    }),
  analytics: () =>
    JSON.stringify({
      summary:
        "A steady week: scores trended upward, time-on-task stayed healthy, and your route held stable. Keep the daily rhythm going.",
    }),
  passport: () =>
    JSON.stringify({
      note: "Skill profile synced. Credential record updated.",
    }),
  roadmap: (o) => {
    const u = userObj(o) as { route?: string };
    const es = isSpanish(o);
    const reasons: Record<string, { en: string; es: string }> = {
      accelerated: {
        en: "Outstanding work today — tomorrow shifts to the fast lane with advanced concepts pre-loaded.",
        es: "Trabajo sobresaliente: mañana pasas a la vía rápida con conceptos avanzados.",
      },
      skip: {
        en: "Three days of mastery in a row — you've earned a skip past content you already own.",
        es: "Tres días seguidos de dominio: te ganaste un salto sobre contenido que ya dominas.",
      },
      normal: {
        en: "Solid, steady progress — keeping the standard path to consolidate today's concepts.",
        es: "Avance sólido y constante: mantienes el camino estándar para consolidar los conceptos de hoy.",
      },
      remedial: {
        en: "Today had some tough spots — tomorrow adds a gentle practice loop to lock in the basics.",
        es: "Hoy hubo partes difíciles: mañana agregamos una vuelta de práctica suave para afianzar lo básico.",
      },
    };
    const r = reasons[u.route ?? "normal"] ?? reasons.normal;
    const focus = es
      ? ["Conceptos centrales de la semana", "Práctica con herramientas"]
      : ["This week's core concepts", "Hands-on tool practice"];
    return JSON.stringify({ reason: es ? r.es : r.en, focusAreas: focus });
  },
  "news-daily": (o) => {
    const es = isSpanish(o);
    const items = es
      ? [
          { headline: "Los asistentes de IA se vuelven compañeros de trabajo", body: "En todas las industrias, los equipos usan asistentes de IA para redactar, investigar y planificar. Las mayores ganancias van a quienes aprenden a dirigir la IA con claridad." },
          { headline: "La IA agéntica asume trabajos de varios pasos", body: "Los sistemas más nuevos planifican, usan herramientas y completan tareas de varios pasos con puntos de control humanos." },
          { headline: "Médicos y la IA leen imágenes médicas más rápido", body: "Los hospitales informan que la revisión asistida por IA ayuda a detectar hallazgos sutiles antes, siempre con el médico decidiendo." },
          { headline: "Las pequeñas empresas automatizan lo aburrido", body: "Los flujos de IA sin código ahorran horas semanales a equipos pequeños, sin programadores." },
        ]
      : [
          { headline: "AI assistants become everyday work partners", body: "Across industries, teams now use AI assistants for drafting, research, and planning. The biggest gains go to people who learn to direct AI clearly." },
          { headline: "Agentic AI takes on multi-step work", body: "The newest AI systems plan, use tools, and complete multi-step tasks with human checkpoints along the way." },
          { headline: "Doctors pair with AI to read scans faster", body: "Hospitals report that AI-assisted image review helps radiologists catch subtle findings earlier — with the doctor always making the final call." },
          { headline: "Small businesses automate the boring parts", body: "From invoice sorting to customer replies, no-code AI workflows are saving small teams hours each week." },
        ];
    return JSON.stringify({ items });
  },
};

export function getMock(key: string, opts: CallClaudeOpts): string {
  const fn = MOCKS[key];
  if (fn) return fn(opts);
  return JSON.stringify({ message: "Mock response", key });
}
