"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function GlobalAudio() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const pathname = usePathname();

  const [isPlaying, setIsPlaying] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const isAdmin = pathname.startsWith("/admin");

  // Unlock autoplay only on real user activation gestures (never mousemove/scroll).
  useEffect(() => {
    if (isAdmin || hasInteracted) return;

    const handleInteraction = () => {
      setHasInteracted(true);
      const audio = audioRef.current;
      if (!audio) return;
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    };

    const events: Array<keyof DocumentEventMap> = [
      "click",
      "touchstart",
      "keydown",
    ];
    events.forEach((event) =>
      document.addEventListener(event, handleInteraction, { once: true })
    );
    return () => {
      events.forEach((event) =>
        document.removeEventListener(event, handleInteraction)
      );
    };
  }, [hasInteracted, isAdmin]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isAdmin) {
      audio.pause();
    } else if (isPlaying && hasInteracted) {
      audio.play().catch(() => setIsPlaying(false));
    }
  }, [isAdmin, isPlaying, hasInteracted]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHasInteracted(true);
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  if (isAdmin) return null;

  return (
    <>
      <audio
        ref={audioRef}
        src="/hacker_music.mp3"
        loop
        preload="metadata"
      />

      <button
        type="button"
        className="global-audio-btn flex items-center justify-center font-mono font-bold hover:bg-[#003300]"
        onClick={togglePlay}
        style={{
          position: "fixed",
          bottom: "35px",
          right: "102px",
          width: "50px",
          height: "50px",
          background: "black",
          color: "#00ff41",
          border: "2px solid #00ff41",
          boxShadow: isPlaying ? "0 0 15px rgba(0,255,65,0.4)" : "none",
          cursor: "pointer",
          zIndex: 9990,
          transition: "all 0.3s",
          fontSize: "1rem",
        }}
        title={isPlaying ? "MUTE_AUDIO" : "PLAY_AUDIO"}
        aria-label={isPlaying ? "Mute background audio" : "Play background audio"}
      >
        {isPlaying ? "[ON]" : "[OFF]"}
      </button>
    </>
  );
}
