import { motion } from "framer-motion";

interface CyberpunkCardProps {
  title: string;
  time: string;
  description: string;
  index: number;
  totalItems: number;
}

const CyberpunkCard: React.FC<CyberpunkCardProps> = ({ title, time, description, index, totalItems }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="relative grid grid-cols-[48px_1fr] gap-5 py-4 md:grid-cols-[60px_1fr]"
    >
      <div className="relative flex justify-center"><span className="z-10 grid h-9 w-9 place-items-center rounded-full border border-violet-500/50 bg-[#09070d] text-[9px] text-violet-300">{String(index+1).padStart(2,"0")}</span>{index<totalItems-1&&<span className="absolute top-9 bottom-[-2rem] w-px bg-gradient-to-b from-violet-500/60 to-white/5"/>}</div>
      <div><p className="mb-3 text-[9px] tracking-[.35em] text-violet-400">{time}</p><h3 className="text-xl font-semibold tracking-tight text-[#eeeaf2] md:text-2xl">{title}</h3><p className="mt-2 max-w-3xl text-sm leading-6 text-white/45">{description}</p></div>
    </motion.div>
  );
};

export default CyberpunkCard;

