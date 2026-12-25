"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

type Player = {
  mute(): void;
  unMute(): void;
  playVideo(): void;
  isMuted(): boolean;
};
type PlayerEvent = { target: Player };
declare global {
  interface Window {
    YT?: { Player: new (frame: HTMLIFrameElement, options: { events: {
      onReady(event: PlayerEvent): void;
      onAutoplayBlocked(event: PlayerEvent): void;
      onStateChange(event: PlayerEvent & {data:number}): void;
    } }) => Player };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export default function ShortHighlight(){
  const [play, setPlay] = useState<"sound" | "silent" | null>(null);
  const preview = useRef<HTMLButtonElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const player = useRef<Player | null>(null);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const element = frame.current;
    if (!play || !element) return;
    let active = true;
    function connect() {
      if (!active || !element || !window.YT?.Player) return;
      new window.YT.Player(element, {events: {
        onReady({target}) {
          if (!active) return;
          player.current = target;
          if (play === "silent") target.mute();
          else target.unMute();
          setMuted(play === "silent");
          target.playVideo();
        },
        onAutoplayBlocked({target}) {
          if (!active) return;
          setMuted(true);
          if (!target.isMuted()) {
            target.mute();
            target.playVideo();
          }
        },
        onStateChange({target,data}) {
          if (active && data === 1) setMuted(target.isMuted());
        },
      }});
    }
    if (window.YT?.Player) connect();
    else {
      window.onYouTubeIframeAPIReady = connect;
      if (!document.getElementById("short-api")) {
        const script = document.createElement("script");
        script.id = "short-api";
        script.src = "https://www.youtube.com/iframe_api";
        script.onerror = () => script.remove();
        document.head.append(script);
      }
    }
    return () => {
      active = false;
      player.current = null;
      if (window.onYouTubeIframeAPIReady === connect) delete window.onYouTubeIframeAPIReady;
    };
  }, [play]);

  useEffect(() => {
    const target = preview.current;
    if (play || !target || !("IntersectionObserver" in window) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let interacted = false;
    const remember = (event: MouseEvent) => { if (event.isTrusted) interacted = true; };
    window.addEventListener("click", remember, true);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= 0.65) {
        setPlay(current => current ?? (interacted ? "sound" : "silent"));
        observer.disconnect();
      }
    }, { threshold: 0.65 });
    observer.observe(target);
    return () => {
      observer.disconnect();
      window.removeEventListener("click", remember, true);
    };
  }, [play]);
  return <section className="section-shell short-highlight">
    <div><strong>90 LANGKAH CPNS　/　KUIS TWK</strong>
    <h2>DPR atau MPR yang melantik Presiden?</h2>
    <p>Tentukan pilihanmu, lalu cek jawabannya di video singkat ini.</p>
    <div className="cta-row"><a href="https://www.youtube.com/shorts/Tvqv7bg1JjI" target="_blank" rel="noopener">Buka di YouTube ↗</a>
    <Link href="/hari/11">Pelajari Hari 11 →</Link></div>
    {muted && <button type="button" className="sound-toggle" onClick={()=>{
      player.current?.unMute();
      player.current?.playVideo();
      setMuted(false);
    }}>🔊 Aktifkan suara</button>}</div>
    {play ? <iframe ref={frame} title="Kuis TWK Hari 11 dari 90 Langkah CPNS"
      src={`https://www.youtube-nocookie.com/embed/Tvqv7bg1JjI?enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}&playsinline=1&autoplay=${play === "silent" ? 1 : 0}&mute=${play === "silent" ? 1 : 0}`}
      allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen/> :
    <button ref={preview} onClick={()=>setPlay("sound")}><span aria-hidden="true">▶</span> Putar Short</button>}
  </section>;
}
