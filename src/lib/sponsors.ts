export interface Sponsor {
  name: string;
  logo: string;
  description: string;
  website: string;
  darkBackground?: boolean;
}

export const currentSponsors: Sponsor[] = [
  {
    name: "n8n",
    logo: "/n8n-logo.webp",
    description: "Connect apps and automate workflows with visual tools and code.",
    website: "https://n8n.io/",
  },
  {
    name: "Pie.host",
    logo: "/piehost-logo.svg",
    description: "Cloud hosting and developer hiring for software teams.",
    website: "https://piehost.com/",
    darkBackground: true,
  },
  {
    name: "Fueler",
    logo: "/fueler-logo.svg",
    description: "Build a portfolio that shows your skills through real projects.",
    website: "https://fueler.io/",
  },
  {
    name: "CodeCrafters",
    logo: "/codecraftersio-logo.webp",
    description: "Learn how tools like Git and Redis work by building them from scratch.",
    website: "https://codecrafters.io/",
  },
];
