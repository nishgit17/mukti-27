"use client";
import Image from "next/image";
import Link from "next/link";
import { Linkedin, Twitter } from "lucide-react";

const speakers = [
  { name:"Ali Solanki", image:"/images/ali.png", bio:"MetaRizz Technologies Founder | Blockchain developer skilled in building decentralized applications and smart contracts using Solidity on Ethereum and other Web3 platforms.", linkedin:"https://www.linkedin.com/in/alisolanki/", twitter:"https://x.com/alisolankii" },
  { name:"Riti Kumari", image:"/images/riti.png", bio:"SDE-III @ Walmart Global Tech | Educator, YouTuber, and Public Speaker sharing insights on tech, growth, and innovation.", linkedin:"https://www.linkedin.com/in/riti2409/", twitter:"/" }
];
export function SpeakerCards(){return <section id="speakers" className="mx-auto max-w-7xl scroll-mt-28 px-6 py-24 sm:px-12 lg:px-20"><p className="section-kicker"><span>04</span> Voices</p><h2 className="section-title mt-6">Our Speakers</h2><div className="mt-12">{speakers.map((s,i)=><article key={s.name} className={`speaker-row ${i%2?"speaker-reverse":""}`}><div className="speaker-portrait"><Image src={s.image} alt={s.name} fill sizes="(max-width:768px) 80vw, 28vw" className="object-cover"/><span className="speaker-orbit-dot"/></div><div className="speaker-copy"><span className="speaker-number">0{i+1}</span><h3>{s.name}</h3><div className="speaker-rule"/><p>{s.bio}</p><div className="mt-7 flex gap-3"><Link href={s.linkedin} aria-label={`${s.name} LinkedIn`} className="social-icon"><Linkedin size={16}/></Link>{s.twitter!=="/"&&<Link href={s.twitter} aria-label={`${s.name} X`} className="social-icon"><Twitter size={16}/></Link>}</div></div></article>)}</div></section>}
