"use client";

import React, { useEffect, useState } from "react";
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
  const [isLightBackground, setIsLightBackground] = useState(false);

  useEffect(() => {
    let frame = 0;

    const updateBackgroundTheme = () => {
      frame = 0;
      const probeY = Math.min(96, window.innerHeight * 0.12);
      const lightSections = document.querySelectorAll(".showdown-feature, .post-showdown");
      const onLightBackground = Array.from(lightSections).some((section) => {
        const rect = section.getBoundingClientRect();
        return rect.top <= probeY && rect.bottom >= probeY;
      });

      setIsLightBackground(onLightBackground);
    };

    const onScrollOrResize = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateBackgroundTheme);
    };

    updateBackgroundTheme();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, []);

  return (
    <nav
      className={cn("navbar fixed inset-x-4 sm:inset-x-8 mx-auto z-50 max-w-7xl rounded-full border border-white/[0.16] bg-transparent px-5 py-3 backdrop-blur-[2px]", isLightBackground && "navbar-on-light border-black/[0.12]", className)}
    >
      <ul className="flex items-center justify-between gap-3">
        <li className="mr-auto flex shrink-0 items-center gap-2.5">
          <Link href="/" aria-label="MUKTI home — GLUG and NIT Durgapur" className="flex items-center gap-2.5">
            <Image src="/images/glug-logo.png" alt="GNU/Linux Users’ Group, NIT Durgapur" width={46} height={46} priority className="h-10 w-10 object-contain sm:h-11 sm:w-11" />
            <Image src="/images/nit-dgp-logo.png" alt="National Institute of Technology Durgapur" width={46} height={48} priority className="navbar-logo h-10 w-10 object-contain sm:h-11 sm:w-11" />
          </Link>
        </li>
        <NavItem href="/#speakers" label="Speakers" hovered={hovered} setHovered={setHovered} isLightBackground={isLightBackground} />
        <NavItem href="/#sponsors" label="Sponsors" hovered={hovered} setHovered={setHovered} isLightBackground={isLightBackground} />
        <NavItem href="/#about" label="About Us" hovered={hovered} setHovered={setHovered} isLightBackground={isLightBackground} />
        <NavItem href="/#merch" label="Merch" hovered={hovered} setHovered={setHovered} isLightBackground={isLightBackground} />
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
  isLightBackground: boolean;
}

function NavItem({ href, label, hovered, setHovered, isLightBackground }: NavItemProps) {
  return (
    <motion.li
      onHoverStart={() => setHovered(label)}
      onHoverEnd={() => setHovered(null)}
      className="relative"
    >
      <Link href={href} className={cn("text-[9px] uppercase tracking-[.25em] transition sm:text-[10px]", isLightBackground ? "text-[#2d2435]/75 hover:text-[#7045aa]" : "text-white/70 hover:text-white")}>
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

