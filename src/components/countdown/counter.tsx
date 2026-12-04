"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { CountdownParts, getCountdownParts } from "./countdownUtils";

export default function Counter({ initialCountdown }: { initialCountdown: CountdownParts }) {
  const [countdown, setCountdown] = useState(initialCountdown);

  const interval = useRef<ReturnType<typeof setInterval>>();

  const startTimer = () => {
    const updateCountdown = () => setCountdown(getCountdownParts());
    updateCountdown();
    interval.current = setInterval(updateCountdown, 1000);
  };

  useEffect(() => {
    startTimer();
    return () => {
      if (interval.current) {
        clearInterval(interval.current);
      }
    };
  }, []);

  return (
    <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-28 sm:px-12 lg:grid-cols-[.8fr_1.5fr] lg:px-20">
      <div><p className="section-kicker"><span>02</span> Transmission</p><h2 className="section-title mt-6 max-w-md">Countdown to the Future</h2><p className="mt-5 text-sm text-white/45">Join us for an unforgettable Mukti experience!</p></div>
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
        {[{label:'Days',value:countdown.days},{label:'Hours',value:countdown.hours},{label:'Minutes',value:countdown.minutes},{label:'Seconds',value:countdown.seconds}].map((item)=><div key={item.label} className="count-dial"><motion.div className="count-dial-value">{item.value}</motion.div><div className="count-dial-label">{item.label}</div><i/></div>)}
      </div>
    </section>
  );
}

