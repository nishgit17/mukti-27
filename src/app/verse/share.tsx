import { useEffect, useState } from "react";
import { Profile, stations } from "./game";
import { Download, Share2 } from "lucide-react";

const localPreview =
  typeof window !== "undefined" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
function makeCard(
  name: string,
  xp: number,
  achievement: string,
  foil: boolean,
) {
  const card = document.createElement("canvas");
  card.width = 1080;
  card.height = 1350;
  const c = card.getContext("2d")!;
  const accent = foil ? "#ffcc70" : "#66ffe9";
  const glow = c.createRadialGradient(540, 515, 200, 540, 515, 670);
  glow.addColorStop(0, "#120932");
  glow.addColorStop(0.15, foil ? "#c96443" : "#9143f4");
  glow.addColorStop(0.53, "#251753");
  glow.addColorStop(1, "#080918");
  c.fillStyle = glow;
  c.fillRect(0, 0, 1080, 1350);
  c.fillStyle = "#fff";
  for (let i = 1; i < 310; i++)
    c.fillRect((i * 127) % 1080, (i * i * 79) % 1290, i % 4, i % 4);
  c.strokeStyle = accent;
  c.lineWidth = 4;
  c.strokeRect(38, 38, 1004, 1274);
  c.beginPath();
  c.ellipse(540, 515, 444, 72, -0.29, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  c.arc(540, 515, 248, 0, Math.PI * 2);
  c.fillStyle = "#0c0920";
  c.fill();
  c.stroke();
  function label(text: string, y: number, size: number, color = "#ffffff") {
    c.fillStyle = color;
    c.textAlign = "center";
    c.font = "bold " + size + "px Arial, sans-serif";
    c.fillText(text, 540, y, 930);
  }
  label("MUKTIVERSE   /   2027", 151, 52);
  label(foil ? "★   ELITE   ★" : "✦", 498, 62, accent);
  label("CLEARED", 602, 70);
  label(achievement, 902, 92);
  label(name + "   ·   " + xp + " XP", 1026, 50, accent);
  label("Can you beat my run?", 1180, 47);
  label(
    localPreview ? "#MUKTI2027" : location.host + "/verse",
    1255,
    32,
    accent,
  );
  return card;
}
export function ShareCard({
  me,
  mission,
  route,
}: {
  me: Profile;
  mission?: number;
  route?: string;
}) {
  const wave = me.record ?? 0;
  const achievement = route
    ? route
    : mission !== undefined
      ? stations[mission].name
      : wave
        ? "Vesper · Depth " + wave
        : me.done.length + " / 7 missions";
  const [file, setFile] = useState<File>(),
    [message, setMessage] = useState("");
  const earned = !!(wave || me.done.length);
  useEffect(() => {
    if (!earned) return;
    let active = true;
    makeCard(me.name, me.xp, achievement, wave >= 3).toBlob((blob) => {
      if (blob && active)
        setFile(new File([blob], "MUKTIverse.png", { type: "image/png" }));
    });
    return () => {
      active = false;
    };
  }, [me.name, me.xp, achievement, wave, earned]);
  if (!file || !earned) return null;
  function save() {
    if (!file) return;
    const url = URL.createObjectURL(file),
      a = document.createElement("a");
    a.download = file.name;
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  async function share() {
    const text =
      "I cleared " +
      achievement +
      " in MUKTIverse! Can you beat my run? " +
      (localPreview ? "" : location.origin + "/verse ") +
      "#MUKTI2027";
    try {
      if (file && navigator.canShare?.({ files: [file] }))
        await navigator.share({ text, files: [file] });
      else if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setMessage("Challenge copied. Download your card to attach it.");
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setMessage("Sharing unavailable. Save your card instead.");
    }
  }
  return (
    <div className="v-share">
      <button className="v-action" onClick={share}>
        <Share2 size={15} /> Share run
      </button>
      <button className="v-action" onClick={save}>
        <Download size={15} /> Save card
      </button>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
