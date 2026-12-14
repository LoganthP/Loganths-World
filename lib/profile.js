export const manifest = {
  models: "/models/index.json",
  portrait: "/loganth.webp",
  icons: "/tech/",
  previews: { NexMind: "/nexmind.jpg", "TEJAS-CV": "/tejas.jpg" },
};
export const profile = {
  name: "Loganth",
  handle: "LoganthP",
  location: "Mysuru, India",
  headline: "Software engineer building AI, cybersecurity and full-stack products",
  availability:
    "Final-year B.E. Computer Science student graduating in 2027, open to software engineering roles and internships.",
  email: "loganthp55@gmail.com",
  github: "https://github.com/LoganthP",
  leetcode: "https://leetcode.com/u/loganthp-1910/",
  linkedin: "https://www.linkedin.com/in/loganth-p-158667280/",
  bio: "Hi, I’m Loganth, a Computer Science undergraduate passionate about cybersecurity, AI and software engineering. I build intelligent applications and network monitoring tools, combining cloud technologies and DevOps to solve real-world problems.",
  summaries: {
    EarVan: "EarVan helps people with hearing loss distinguish speech from background noise.",
    "TEJAS-CV": "TEJAS-CV checks computer vision models and datasets for signs of tampering.",
  },
  featured: [
    "NexMind",
    "TEJAS-CV",
    "EarVan",
    "SpaceML",
    "Self-Healing-RAG",
    "Intelliward",
  ],
  // Repositories that never appear in the gallery: the profile README, the
  // pre-rename copy of NexMind and earlier portfolio sites. GITHUB_EXCLUDE adds more.
  hiddenRepos: ["LoganthP", "NexusAI", "MyPortfolio", "Portfolio-Lovable"],
  experience: [
    ["2026 – 27", "GDSC Lead", "Google Developer Student Clubs, VVCE Mysuru"],
    [
      "Sep 2026",
      "Frontend Trainee",
      "Incture Technologies · React and responsive interfaces",
    ],
    [
      "Aug – Sep 2025",
      "Radar Engineering Intern",
      "LRDE, DRDO · Radar digital signal processing",
    ],
  ],
  education: [
    "B.E. Computer Science & Engineering",
    "Vidyavardhaka College of Engineering, Mysuru",
    "2023 – 2027 (expected) · CGPA 7.84 / 10",
  ],
  achievements: [
    ["3rd Place", "GLYTCH National Level Hackathon"],
    ["Top 10", "Cloud Computing course hackathon"],
    ["Cloud Engineer track", "Google Cloud Career Launchpad"],
    ["Certified", "Data Analytics using Python · Wipro Certification Program"],
  ],
};
export const { previews, portrait } = manifest;
export const icon = (id) =>
  manifest.icons + id + (id === "n8n" ? ".png" : ".svg");
