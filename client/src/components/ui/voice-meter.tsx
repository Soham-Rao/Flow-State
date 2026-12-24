import { useEffect, useRef } from "react";

const samples = 16;

// Read the recorder's existing microphone stream without connecting it to speakers.
export function VoiceMeter({ stream, paused }: { stream: MediaStream | null; paused: boolean }) {
  const bars = useRef<HTMLSpanElement>(null);
  const frozen = useRef(paused);
  useEffect(() => { frozen.current = paused; }, [paused]);

  useEffect(() => {
    if (!stream || !bars.current || !window.AudioContext) return;
    const columns = Array.from(bars.current.children) as HTMLElement[];
    const levels = new Array<number>(samples).fill(3);
    let context: AudioContext | undefined;
    let interval: number | undefined;
    try {
      context = new AudioContext();
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      const data = new Float32Array(analyser.fftSize);
      if (context.state === "suspended") void context.resume().catch(() => {});
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      interval = window.setInterval(() => {
        if (frozen.current || document.hidden) return;
        analyser.getFloatTimeDomainData(data);
        let power = 0;
        for (const value of data) power += value * value;
        const db = 10 * Math.log10(power / data.length);
        const height = 3 + Math.round(21 * Math.max(0, Math.min(1, (db + 50) / 34)));
        levels.shift();
        levels.push(height);
        columns.forEach((bar, index) => { bar.style.height = levels[index] + "px"; });
      }, reduced ? 180 : 65);
    } catch {
      // Recording still works when a browser cannot attach a Web Audio analyser.
    }
    return () => {
      clearInterval(interval);
      void context?.close().catch(() => {});
    };
  }, [stream]);

  return <span className="voice-meter" ref={bars} aria-hidden="true" data-paused={paused}>
    {Array.from({ length: samples }, (_, i) => <i key={i}/>)}
  </span>;
}
