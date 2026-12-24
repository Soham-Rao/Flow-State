import { Pause, Play } from "lucide-react";
import { useRef, useState } from "react";

function clock(seconds: number) {
  const n = Math.max(0, Math.floor(seconds));
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
}

export function AudioPlayer({ src, duration = 0 }: { src: string; duration?: number }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(duration);
  const [rate, setRate] = useState(1);
  const [failed, setFailed] = useState(false);

  return <div className="fs-audio" onClick={event => event.stopPropagation()}>
    <audio ref={audio} src={src} preload="metadata"
      onDurationChange={({currentTarget}) => {
        if (Number.isFinite(currentTarget.duration)) setLength(currentTarget.duration);
      }}
      onTimeUpdate={event => setTime(event.currentTarget.currentTime)}
      onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onError={() => setFailed(true)} />
    <button type="button" aria-label={playing ? "Pause audio" : "Play audio"} onClick={() => {
      const player = audio.current;
      if (!player) return;
      if (!player.paused) return player.pause();
      setFailed(false);
      void player.play().catch(() => setFailed(true));
    }}>{playing ? <Pause size={16}/> : <Play size={16}/>}</button>
    <div className="min-w-0">
      <input type="range" aria-label="Audio position" min={0} max={length || 1} step={0.1}
        value={Math.min(time, length)} disabled={!length} aria-valuetext={clock(time)}
        style={{backgroundSize: (length ? Math.min(100,time / length * 100) : 0) + "% 4px, 100% 4px"}}
        onChange={event => {
          const seconds = event.currentTarget.valueAsNumber;
          if (audio.current) audio.current.currentTime = seconds;
          setTime(seconds);
        }}/>
      <span>{failed ? "Playback unavailable" : clock(time) + " / " + clock(length)}</span>
    </div>
    <button type="button" aria-label={"Playback speed " + rate + "x"} onClick={() => {
      const next = rate === 2 ? 1 : rate + .5;
      if (audio.current) audio.current.playbackRate = next;
      setRate(next);
    }}>{rate}×</button>
  </div>;
}
