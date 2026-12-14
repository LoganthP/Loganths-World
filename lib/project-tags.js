const aliases = new Map();
const key = (s) => s.toLowerCase().replace(/[ ._-]/g, "");
for (const group of [
  "React reactjs react-app",
  "Vite vitejs",
  "PyTorch torch",
  "Three.js threejs",
  "React_Three_Fiber r3f",
  "Node.js nodejs",
  "Next.js nextjs",
  "SQLite sqlite3",
  "Python python-project",
  "Rust rust-lang",
  "TypeScript typescript-library",
  "LangChain",
  "ONNX",
  "FastAPI",
  "JavaScript js",
  "HTML",
  "CSS",
  "Tailwind_CSS",
  "MongoDB mongodb-atlas",
  "Redis",
  "DuckDB duckdb-database",
  "Express expressjs",
  "Prisma",
  "Firebase",
  "AWS",
  "Terraform",
  "Docker docker-compose",
  "Ollama",
  "Socket.IO",
  "PySpark",
  "Apache_Spark",
  "Jupyter jupyter-notebooks",
  "OpenCV computer-vision-opencv",
  "XGBoost",
  "Tkinter",
  "Tauri tauri-app",
  "Sentence_Transformers",
  "Framer_Motion",
  "GitHub_Actions",
  "GitHub_API",
  "ByteTrack",
  "WebSocket",
  "Spark_SQL",
  "Spark_MLlib",
  "Hive",
  "HDFS hadoop-hdfs",
  "asyncio asyncio-python",
  "zxcvbn",
]) {
  const [name, ...variants] = group.split(" ");
  for (const v of [name, ...variants])
    aliases.set(key(v), name.replaceAll("_", " "));
}
export const technologyName = (value) => aliases.get(key(value)) || value;
export function classify(repo) {
  const tech = new Set(),
    topics = new Set();
  const extra = {
    NexMind: ["Python", "RAG", "LangChain"],
    "TEJAS-CV": ["React", "FastAPI", "PyTorch", "ONNX"],
    EarVan: ["Python", "Audio processing"],
  };
  for (const tag of [...(repo.topics || []), ...(extra[repo.name] || [])]) {
    const bundle = {
      "react-vite-tailwindcss-typescript": [
        "React",
        "Vite",
        "Tailwind CSS",
        "TypeScript",
      ],
      "html-css-js": ["HTML", "CSS", "JavaScript"],
      "html-css-javascript": ["HTML", "CSS", "JavaScript"],
    }[tag];
    if (bundle) {
      bundle.forEach((t) => tech.add(t));
      continue;
    }
    const name = aliases.get(key(tag));
    if (name) tech.add(name);
    else
      topics.add(
        {
          rag: "RAG",
          "retrieval-augmented-generation": "RAG",
          "3dvisualization": "3d visualization",
        }[tag] || tag.toLowerCase().replaceAll("-", " "),
      );
  }
  return { tech: [...tech], topics: [...topics] };
}
