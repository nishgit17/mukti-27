import { problemStatements } from "./statements";

export const event = {
  name: "Showdownn ’24",
  tagline: "Team Up. Code. Create. Conquer.",
  overview: "The official hackathon of NIT Durgapur, organised by GNU/Linux Users’ Group. Teams submit an initial idea and prototype for shortlisting, then selected teams build and present their solution at the on-campus final.",
  dates: "17–19 January 2025",
  venue: "National Institute of Technology Durgapur, Mahatma Gandhi Road, A-Zone, Durgapur, West Bengal 713209, India",
  hackathonDate: "18 January 2025 · 08:30 IST",
  duration: "12 hours",
  registrationUrl: "https://unstop.com/p/showdownn-gnulinux-users-group-nit-durgapur-1225647",
  discordUrl: "https://discord.gg/5nSsd6XADA",
  email: "nitdlug@gmail.com",
  mapUrl: "https://www.google.com/maps/@23.5472419,87.2925633,17.28z",
  contacts: [
    { name: "Sravan Pudi", phone: "+91 8977606575" },
    { name: "Devansh Srivastava", phone: "+91 9721161889" },
  ],
  organizer: "GNU/Linux Users’ Group, NIT Durgapur",
  prizes: "₹20,000+ total prize pool",
  prizeNote: "Certificates recognising participants’ expertise and impact. The source site does not publish prize-by-place amounts or named bounties.",
  perks: "Exclusive Showdownn swag and goodies for eligible participants; mentor sessions; a 12-hour on-campus build and final showcase.",
} as const;

export const tracks = [
  { title: "Fintech", image: "/showdown/finance.webp", description: "Build practical financial technology that makes payments, credit, and trade clearer, safer, and more accessible.", problems: problemStatements.Fintech },
  { title: "Logistics", image: "/showdown/map.webp", description: "Design smarter ways to move, track, and fulfill goods across changing real-world conditions.", problems: problemStatements.Logistics },
];

// Archived Showdownn ’24 schedule. Keep this data alongside the existing
// timeline UI so it can be restored and edited when the new edition is ready.
export const pastEditionSchedule = [
  ["14 Nov 2024 · 21:00 IST", "Registration begins", "Registration opens to eligible participants."],
  ["22 Nov 2024 · 20:00 IST", "Problem statement drop", "Fintech and Logistics domains, each with three challenges, are released."],
  ["31 Dec 2024 · 22:00 IST", "Registration closes", "Final call to register, according to the published timeline."],
  ["31 Dec 2024 · 22:00 IST", "Idea submission deadline", "Submit an initial PPT and, if possible, a prototype video."],
  ["1 Jan 2025 · 18:00 IST", "Shortlist & payment portal", "Shortlisted teams are announced and the payment portal opens."],
  ["4 Jan 2025 · 14:00 IST", "Payment portal closes", "Last day for shortlisted teams to complete the ₹1,000 offline participation convenience charge."],
  ["6 Jan 2025 · 14:00 IST", "Final shortlist", "Final teams for the on-campus round are announced."],
  ["18 Jan 2025 · 08:30 IST", "12-hour hackathon", "Build, test, and refine a solution at NIT Durgapur."],
  ["19 Jan 2025 · 10:00 IST", "Awards & closing", "Winners are announced and the event closes."],
] as const;

export const schedule = [
  ["MUKTI ’27 · OFFICIAL UPDATE", "The official MUKTI ’27 schedule is coming soon", "Event dates, session timings, and day-wise details will be announced here once confirmed."],
] as const;

export const faqs = [
  ["Who can participate?", "Showdownn is open to college students from any year and specialization. Inter-college and inter-specialization teams are welcome."],
  ["How many members per team?", "Teams must have 2 to 4 members. Each team must have a unique name, and team composition cannot change after registration closes."],
  ["Is there a registration fee?", "Registration is free. Selected teams for the offline hackathon pay ₹1,000 as convenience charges for the on-campus event."],
  ["What is the prize pool?", "The published prize pool is over ₹20,000, with certificates recognising expertise and impact."],
  ["Will participants receive goodies?", "Yes. Eligible participants receive exclusive Showdownn swag and goodies."],
  ["What are the themes?", "Fintech and Logistics, with three unique problem statements in each domain. Teams select one statement and may not switch midway."],
  ["What is the format and duration?", "The final on-campus round is a 12-hour hackathon at NIT Durgapur."],
  ["What do teams submit?", "An initial PowerPoint presentation is required; a working prototype is optional but encouraged. Published dates conflict: the timeline gives 31 Dec 2024 for registration and submission; the FAQ says PPT by 12 Dec and registration by 10 Dec; the rules say submission by 10 Dec, shortlist on 14 Dec, payment by 17 Dec, and final shortlist on 20 Dec. Check official email/Unstop announcements for applicable deadlines."],
  ["How are teams shortlisted?", "Initial submissions are evaluated for quality, feasibility, and creativity. The final rules also cite creativity, technical execution, feasibility, and alignment with the chosen problem statement."],
  ["Where are announcements shared?", "Official announcements, including problem statement releases and shortlisting notifications, are sent to registered email addresses. The organisers also provide a Discord community."],
  ["What are the conduct and ownership rules?", "Behave professionally and respectfully. Plagiarism, hacking, or cheating results in disqualification. Teams retain project ownership, credit open-source tools and third-party libraries, and permit Showdownn to feature their projects for promotion."],
  ["Who decides the winners?", "Judges evaluate projects; their decisions are final and non-negotiable. Winners are announced at the closing ceremony."],
] as const;

export const rules = [
  "Registration is free for eligible participants; selected offline teams pay ₹1,000 as convenience charges.",
  "Teams must have 2–4 members, any background is welcome, every team needs a unique name, and team changes are not permitted after registration closes.",
  "Choose one Fintech or Logistics problem statement and do not switch during the event.",
  "Submit an initial PPT; a functional prototype is optional but encouraged. Only on-time submissions are evaluated.",
  "Shortlisting is based on the initial submission. The rules page says shortlisted teams are announced 14 Dec and payment is due 17 Dec; the final offline shortlist is announced 20 Dec. These dates conflict with the separate timeline’s 1 Jan and 6 Jan milestones.",
  "Only final-shortlisted teams can attend the on-site round at NIT Durgapur.",
  "Maintain professional behaviour and respect participants, organisers, and judges. Plagiarism, hacking, or cheating means immediate disqualification.",
  "Teams retain project ownership, credit open-source tools and third-party libraries, and allow Showdownn to feature projects for promotional purposes.",
  "Judging criteria: creativity, technical execution, feasibility, and alignment with the problem statement. Judges’ decisions are final.",
  "Official updates and shortlist notifications are sent to registered email addresses; check email regularly.",
] as const;

export const sponsorAssets = [
  { name: "Unstop", image: "https://d8it4huxumps7.cloudfront.net/uploads/images/unstop/branding-guidelines/logos/blue/Unstop-Logo-Blue-Medium.png" },
  { name: "Sponsor mark (unidentified in source)", image: "https://img.icons8.com/?size=120&id=AbQBhN9v62Ob&format=png&color=000000" },
];

export { problemStatements };
