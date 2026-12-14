import { ArrowUpRight, BookOpen, Clapperboard, Trophy, Users } from "lucide-react";
const activities = [
  {
    title: "Cinematic editing",
    icon: Clapperboard,
    instagram: {
      href: "https://www.instagram.com/maiyraandi.editz/",
      label: "@maiyraandi.editz",
    },
    description:
      "I make cinematic edits by cutting and sequencing video clips.",
  },
  {
    title: "Student community",
    icon: Users,
    instagram: {
      href: "https://www.instagram.com/p/DfrLfPeoLC7/",
      label: "GDG lead announcement",
    },
    description:
      "I’m the 2026–27 Google Developer Student Clubs lead at VVCE Mysuru.",
  },
  {
    title: "Hobbies",
    icon: BookOpen,
    description: "I enjoy reading books, listening to music and travelling.",
  },
  {
    title: "Sports",
    icon: Trophy,
    description: "My favourite sports are badminton and swimming.",
  },
];
export default function Interests() {
  return (
    <div className="interestsExhibit">
      {activities.map(({ title, icon: Icon, description, instagram }) => (
        <section key={title}>
          <Icon size={26} aria-hidden="true" />
          <h3>{title}</h3>
          <p>{description}</p>
          {instagram && (
            <a
              className="interestLink"
              href={instagram.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Instagram ${instagram.label} (opens in a new tab)`}
            >
              {instagram.label} <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          )}
        </section>
      ))}
    </div>
  );
}
