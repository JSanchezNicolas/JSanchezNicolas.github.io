/** Todo el contenido del currículum. Para actualizar la web, normalmente basta con editar este archivo. */
export const persona = {
  nombre: "José Sánchez Nicolás",
  puesto: "Ingeniero de software",
  email: "josesn99@gmail.com",
  github: "https://github.com/JSanchezNicolas",
  linkedin: "https://www.linkedin.com/in/jose-s-223b19182/",
  intro:
    "Ingeniero de software en Indra, con Java como lenguaje principal. Me especializo en inteligencia artificial para pagos: mi TFM estudia agentes que pagan solos, dentro de unos límites firmados.",
};

export interface Entrada {
  titulo: string;
  detalle: string;
  texto?: string;
  puntos?: string[];
  tecnologias?: string;
}

export const experiencia: Entrada[] = [
  {
    titulo: "Ingeniero de software",
    detalle: "Indra, desde febrero de 2025",
    puntos: [
      "Desarrollo de aplicaciones en Java con Spring Boot.",
      "Análisis y corrección de incidencias, desde localizar la causa hasta entregar el arreglo.",
      "Trabajo con bases de datos Oracle y con interfaces web en Angular.",
      "Control de versiones con Git, integración continua con Jenkins y seguimiento de tareas en Jira.",
    ],
  },
];

export const tecnologias = [
  { area: "Desarrollo", donde: "En el trabajo", lista: "Java, Spring Boot, Angular, Oracle, SQL" },
  { area: "Herramientas", donde: "En el trabajo", lista: "Git, Jenkins, Jira" },
  { area: "Inteligencia artificial", donde: "En el máster", lista: "Python, Jupyter, spaCy, OR-Tools" },
  { area: "Fundamentos", donde: "En la carrera", lista: "Java concurrente, Java RMI, Swing, Maven, modelado con Modelio" },
  { area: "Lo siguiente", donde: "En aprendizaje", lista: "XGBoost, SHAP, FastAPI, Docker" },
];

export const proyectos: Entrada[] = [
  {
    titulo: "Agente de pagos con mandatos verificables",
    detalle: "TFM, en curso hasta septiembre de 2027",
    texto:
      "Agente autónomo que paga dentro de un mandato firmado y con detección de anomalías. Evaluación comparativa entre raíles bancarios, al estilo de Mastercard Agent Pay, y x402 sobre XRP Ledger.",
    tecnologias: "Agentes con LLM, x402, XRP Ledger",
  },
  {
    titulo: "Sistema bancario concurrente y distribuido",
    detalle: "Universidad de Alcalá, 2023, en pareja",
    texto:
      "Simulación de 200 clientes que operan a la vez en cuatro cajeros, con dos operarios que reponen el efectivo desde un banco central. Un cliente remoto muestra el estado en tiempo real y puede pausar el sistema.",
    tecnologias: "Java, hilos, locks y conditions, RMI, Swing",
  },
  {
    titulo: "Rutas críticas entre refugios",
    detalle: "Máster, enero de 2027",
    texto:
      "Optimización de rutas en cuatro escenarios, incluidos una incidencia en la red y un reparto con dos vehículos. Compara la heurística del vecino más cercano con OR\u2011Tools.",
    tecnologias: "Python, OR-Tools",
  },
  {
    titulo: "Mejora de fotografías nocturnas",
    detalle: "Máster, enero de 2027",
    texto:
      "Transformaciones de intensidad sobre escenas urbanas con poca luz, evaluadas con medidas de brillo, contraste y entropía además de a simple vista.",
    tecnologias: "Python, procesamiento de imagen",
  },
  {
    titulo: "Características del discurso de odio",
    detalle: "Máster, diciembre de 2026",
    texto:
      "Caracterización de noticias y comentarios de prensa digital para buscar rasgos lingüísticos que distingan los mensajes de odio.",
    tecnologias: "Python, spaCy",
  },
  {
    titulo: "Detección de fraude con tarjeta",
    detalle: "Próximo proyecto, 2027",
    texto:
      "Clasificación con muy pocos casos positivos, umbral elegido según el coste de cada error y explicación de cada alerta.",
    tecnologias: "Previsto con XGBoost, SHAP, FastAPI y Docker",
  },
];

export const formacion: Entrada[] = [
  {
    titulo: "Máster Universitario en Inteligencia Artificial",
    detalle: "UNIR, de noviembre de 2026 a septiembre de 2027",
    puntos: [
      "Procesamiento del lenguaje natural",
      "Técnicas de aprendizaje automático",
      "Visión artificial",
      "Razonamiento y planificación automática",
      "Investigación y gestión de proyectos en IA",
      "Aprendizaje no supervisado, desde abril",
      "Redes neuronales y aprendizaje profundo, desde abril",
    ],
  },
  {
    titulo: "Grado en Ingeniería en Sistemas de Información",
    detalle: "Universidad de Alcalá",
    texto: "Programación concurrente y distribuida, ingeniería del software y modelado de sistemas.",
  },
];

/** Versión para el CV en PDF (página /cv/): una hoja, solo con lo hecho o en curso. */
export const pdf = {
  archivo: "/CV-Jose-Sanchez-Nicolas.pdf",
  titular: "Ingeniero de software Java, especializándome en IA para pagos",
  perfil:
    "Ingeniero de software en Indra, con experiencia en desarrollo Java con Spring Boot y en la resolución de incidencias. Curso el Máster en Inteligencia Artificial de UNIR, con un TFM sobre agentes que pagan de forma autónoma dentro de límites firmados por el usuario.",
  empresa: { puesto: "Ingeniero de software", lugar: "Indra", fechas: "Febrero de 2025 a la actualidad" },
  competencias: [
    ["Desarrollo", "Java, Spring Boot, Angular, SQL, Oracle"],
    ["Herramientas", "Git, Jenkins, Jira, Maven"],
    ["Inteligencia artificial", "Python, spaCy, OR-Tools, Jupyter"],
    ["Fundamentos", "Concurrencia, sistemas distribuidos (RMI), modelado de software"],
  ],
  proyectos: [
    { titulo: "Agente de pagos con mandatos verificables", contexto: "TFM, UNIR", fechas: "En curso, hasta septiembre de 2027", texto: "Agente autónomo que paga dentro de un mandato firmado, con detección de anomalías. Compara raíles bancarios, al estilo de Mastercard Agent Pay, con x402 sobre XRP Ledger.", tecnologias: "Agentes con LLM, x402, XRP Ledger" },
    { titulo: "Sistema bancario concurrente y distribuido", contexto: "Universidad de Alcalá, en pareja", fechas: "2023", texto: "Simulación de 200 clientes que operan a la vez en cuatro cajeros, con un banco central y un cliente remoto que supervisa y pausa el sistema en tiempo real.", tecnologias: "Java, hilos, locks y conditions, RMI, Swing" },
    { titulo: "Rutas críticas entre refugios", contexto: "Máster, UNIR", fechas: "En curso, hasta enero de 2027", texto: "Optimización de rutas en cuatro escenarios, con incidencias en la red y reparto con dos vehículos. Compara una heurística voraz con OR\u2011Tools.", tecnologias: "Python, OR-Tools" },
    { titulo: "Características del discurso de odio", contexto: "Máster, UNIR", fechas: "Diciembre de 2026", texto: "Caracterización de noticias y comentarios de prensa digital para buscar rasgos lingüísticos que distingan los mensajes de odio.", tecnologias: "Python, spaCy" },
  ],
  formacion: [
    { titulo: "Máster Universitario en Inteligencia Artificial", lugar: "UNIR", fechas: "Noviembre de 2026 a septiembre de 2027", texto: "Aprendizaje automático, procesamiento del lenguaje natural, visión artificial, y razonamiento y planificación automática." },
    { titulo: "Grado en Ingeniería en Sistemas de Información", lugar: "Universidad de Alcalá", fechas: "", texto: "" },
  ],
};
