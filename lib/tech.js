export const categories = [
  "Programming Languages",
  "Web Technologies",
  "Databases & Cloud",
  "Tools & Platforms",
  "AI & RAG",
];
const items = [
  [
    [
      "c",
      "C",
      "A compiled language for system software and embedded programs.",
    ],
    [
      "cpp",
      "C++",
      "A language for native applications and performance-sensitive algorithms.",
    ],
    [
      "python",
      "Python",
      "A general-purpose language for data pipelines, automation and machine learning.",
      ["NexMind", "TEJAS-CV", "EarVan"],
    ],
    [
      "java",
      "Java",
      "A JVM language for building portable applications and services.",
    ],
    [
      "matlab",
      "MATLAB",
      "A numerical environment for modelling, simulation and signal analysis.",
    ],
  ],
  [
    ["html", "HTML5", "Semantic markup for structuring web content."],
    ["css", "CSS3", "Styles, responsive layouts and browser animations."],
    [
      "js",
      "JavaScript",
      "The programming language behind interactive browser experiences.",
    ],
    [
      "ts",
      "TypeScript",
      "Static types for JavaScript applications.",
      ["NexMind", "TEJAS-CV", "EarVan"],
    ],
    [
      "react",
      "React",
      "A component library for building interactive user interfaces.",
      ["TEJAS-CV"],
    ],
    [
      "nodejs",
      "Node.js",
      "A JavaScript runtime for servers and developer tools.",
    ],
    [
      "express",
      "Express.js",
      "Routing and middleware for Node.js web services.",
    ],
  ],
  [
    [
      "mongodb",
      "MongoDB",
      "A document database for flexible JSON-like records.",
    ],
    [
      "postgres",
      "PostgreSQL",
      "A relational database with transactional SQL and extensible data types.",
    ],
    [
      "aws",
      "AWS",
      "Amazon Web Services provides cloud compute, networking and storage.",
    ],
    [
      "gcp",
      "Google Cloud Platform",
      "Managed infrastructure, analytics and AI services.",
    ],
    [
      "docker",
      "Docker",
      "Containers package an application with its runtime dependencies.",
    ],
    [
      "kubernetes",
      "Kubernetes",
      "Orchestrates deployment, scaling and recovery of container workloads.",
    ],
    [
      "terraform",
      "Terraform",
      "Declarative infrastructure provisioning and versioning.",
    ],
  ],
  [
    ["git", "Git", "Distributed version control for code and collaboration."],
    [
      "github",
      "GitHub",
      "Repository hosting, code review and project releases.",
      ["NexMind", "TEJAS-CV", "EarVan"],
    ],
    ["gitlab", "GitLab", "A platform for repositories and CI/CD pipelines."],
    [
      "linux",
      "Linux",
      "An open-source operating system kernel used in servers and development environments.",
    ],
    ["jenkins", "Jenkins", "Automates build, test and delivery workflows."],
    [
      "postman",
      "Postman",
      "A workspace for designing, sending and testing API requests.",
    ],
    [
      "n8n",
      "n8n",
      "A visual workflow tool for connecting APIs, events and automations.",
    ],
  ],
  [
    [
      "rag",
      "Retrieval-Augmented Generation",
      "RAG retrieves relevant passages to ground a language model’s answer.",
      ["NexMind"],
    ],
    [
      "langchain",
      "LangChain",
      "A toolkit for connecting language models, retrievers and data sources.",
      ["NexMind"],
    ],
    [
      "faiss",
      "FAISS",
      "A library for similarity search and clustering of dense vectors.",
    ],
    [
      "chromadb",
      "ChromaDB",
      "A database for storing and searching embeddings with metadata.",
    ],
  ],
];
export const technologies = items.flatMap((row, i) =>
  row.map(([id, name, description, projects = []]) => ({
    id,
    name,
    description,
    projects,
    category: categories[i],
  })),
);
export const usage = {
  python:
    "I use Python for repository analysis, computer vision checks and live audio processing.",
  ts: "I use TypeScript in the web interfaces for my featured projects.",
  react: "I built the review interface for TEJAS-CV with React.",
  github:
    "I publish source code and track revisions across my projects on GitHub.",
  rag: "NexMind retrieves relevant code and documents before generating an answer.",
  langchain:
    "In NexMind I use LangChain to connect retrieval with language-model queries.",
};
