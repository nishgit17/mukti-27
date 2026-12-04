"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { cn } from "@/utils/cn";
import { DialogDemo } from "@/components/ui/registerForm";

export function NavbarFloat() {
  return (
    <div className="relative w-full flex items-center justify-center">
      <Navbar className="top-4" />
    </div>
  );
}

function Navbar({ className }: { className?: string }) {
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <nav
      className={cn("navbar fixed inset-x-4 sm:inset-x-8 mx-auto z-50 max-w-7xl rounded-full border border-white/[0.09] bg-[#09070d]/90 px-5 py-3 backdrop-blur-xl",className)}
    >
      <ul className="flex items-center justify-between gap-3">
        <li className="mr-auto flex shrink-0 items-center gap-2.5">
          <Link href="/" aria-label="MUKTI home — GLUG and NIT Durgapur" className="flex items-center gap-2.5">
            <Image src="/images/glug-logo.png" alt="GNU/Linux Users’ Group, NIT Durgapur" width={46} height={46} priority className="h-10 w-10 object-contain sm:h-11 sm:w-11" />
            <Image src="/images/nit-dgp-logo.png" alt="National Institute of Technology Durgapur" width={46} height={48} priority className="h-10 w-10 object-contain sm:h-11 sm:w-11" />
          </Link>
        </li>
        <NavItem href="/#speakers" label="Speakers" hovered={hovered} setHovered={setHovered} />
        <NavItem href="/#sponsors" label="Sponsors" hovered={hovered} setHovered={setHovered} />
        <NavItem href="/#about" label="About Us" hovered={hovered} setHovered={setHovered} />
        <NavItem href="/#merch" label="Merch" hovered={hovered} setHovered={setHovered} />
        <li className="hidden sm:block"><DialogDemo buttonLabel="Register" /></li>
      </ul>
    </nav>
  );
}

interface NavItemProps {
  href: string;
  label: string;
  hovered: string | null;
  setHovered: (value: string | null) => void;
}

function NavItem({ href, label, hovered, setHovered }: NavItemProps) {
  return (
    <motion.li
      onHoverStart={() => setHovered(label)}
      onHoverEnd={() => setHovered(null)}
      className="relative"
    >
      <Link href={href} className="text-[9px] uppercase tracking-[.25em] text-white/55 transition hover:text-white sm:text-[10px]">
        {label}
      </Link>
      {hovered === label && (
        <motion.div
          layoutId="navbar-hover"
          className="absolute inset-0 -z-10 rounded-md bg-white/20"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        />
      )}
    </motion.li>
  );
}

export default Navbar;

