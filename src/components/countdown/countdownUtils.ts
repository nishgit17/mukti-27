const EVENT_START = new Date("2027-01-22T00:00:00+05:30").getTime();

export type CountdownParts = {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
};

const pad = (value: number) => String(value).padStart(2, "0");

export function getCountdownParts(now = Date.now()): CountdownParts {
  const difference = Math.max(0, EVENT_START - now);
  return {
    days: pad(Math.floor(difference / 86_400_000)),
    hours: pad(Math.floor((difference % 86_400_000) / 3_600_000)),
    minutes: pad(Math.floor((difference % 3_600_000) / 60_000)),
    seconds: pad(Math.floor((difference % 60_000) / 1_000)),
  };
}
