import React from "react";
import { BackgroundGradientAnimation } from "@/components/ui/background-gradient-animation";
import { Button } from "../ui/moving-border";
import Image from "next/image";
import { DialogDemo } from "../ui/registerForm";

function Hero() {
  return (
    <div className="relative isolate">
      {/* <BackgroundGradientAnimation
        gradientBackgroundStart="#000000"
        gradientBackgroundEnd="#000000"
        pointerColor="white"
        firstColor="64, 158, 255"   
        secondColor="0, 44, 143"    
        thirdColor="0, 44, 143"     
        fourthColor="64, 158, 255"  
        fifthColor="64, 158, 255"
        className="-z-10"   
              > */}
        <div className="absolute inset-0 z-0 pointer-events-none bg-[#060408]">
          <Image
            src="/images/blue.png"
            alt=""
            layout="fill"
            objectFit="cover"
            className="hue-rotate-[75deg] opacity-40 brightness-75"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-[#050407]" />
        </div>
        <div className="relative z-10 flex flex-col text-center lg:text-left lg:flex-row lg:justify-between items-center mx-auto max-w-[80%] h-screen overflow-hidden">
          <Image src={"/images/mukti.svg"} alt="Mukti logo" width={600} height={600} className="hidden xl:block"/>
          <Image src={"/images/mukti.svg"} alt="Mukti logo" width={200} height={200} className="xl:hidden mt-24"/>
          {/* <Image src={"/images/mukti.svg"} alt="Mukti logo" width={300} height={300} className="xl:hidden md:block mt-24 "/> */}
          {/* <div className="bg-clip-text absolute top-60 right-10 lg:top-28 text-7xl lg:text-hero-font text-transparent drop-shadow-2xl tracking-widest font-bold bg-gradient-to-b from-white/40 to-white/10 opacity-70">
            MUKTI
          </div> */}
          <div className="z-10 flex flex-col gap-6 lg:gap-8 mt-6 lg:mt-32 items-center lg:items-left">
          <h1 className="uppercase z-10 text-4xl lg:text-8xl font-bold text-[#eee9f2] drop-shadow-[0_0_28px_rgba(167,130,190,0.2)]">
            Mukti
          </h1>
          <p className="lg:max-w-3xl z-10 font-light lg:text-xl opacity-80">
          NIT Durgapur&apos;s official FOSS conference MUKTI, a celebration of Free and Open Source Software (FOSS)!
          Dive into a vibrant environment where top FOSS innovators share real-world insights. Connect with like-minded enthusiasts and speakers, exploring the transformative potential of open-source software.
          </p>
          {/* <Button
            borderRadius="2.25rem"
            className="bg-white dark:bg-slate-900 text-black dark:text-white border-neutral-200 dark:border-slate-800"
          >
            Register Yourself
          </Button> */}
          <DialogDemo/>
          </div>
        </div>
      {/* </BackgroundGradientAnimation> */}
    </div>
  );
}

export default Hero;
