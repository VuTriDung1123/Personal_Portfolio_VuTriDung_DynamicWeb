"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function GlobalAudio() {
    const audioRef = useRef<HTMLAudioElement>(null);
    const pathname = usePathname();
    
    const [isPlaying, setIsPlaying] = useState(false);
    const [hasInteracted, setHasInteracted] = useState(false);

    const isAdmin = pathname.startsWith("/admin");

    useEffect(() => {
        if (isAdmin || hasInteracted) return;
        const audio = audioRef.current;
        if (audio) {
            audio.play().then(() => {
                setIsPlaying(true); setHasInteracted(true);
            }).catch(() => { /* Auto-play blocked */ });
        }
    }, [isAdmin, hasInteracted]);

    useEffect(() => {
        const handleInteraction = () => {
            if (!hasInteracted && !pathname.startsWith("/admin")) {
                setHasInteracted(true); setIsPlaying(true);
                if (audioRef.current) audioRef.current.play().catch(() => setIsPlaying(false));
            }
        };
        const events = ["click", "scroll", "mousemove", "touchstart", "keydown"];
        events.forEach(event => document.addEventListener(event, handleInteraction, { once: true }));
        return () => events.forEach(event => document.removeEventListener(event, handleInteraction));
    }, [hasInteracted, pathname]);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        if (isAdmin) audio.pause(); 
        else if (isPlaying && hasInteracted) audio.play().catch(() => setIsPlaying(false));
    }, [pathname, isAdmin, isPlaying, hasInteracted]);

    const togglePlay = (e: React.MouseEvent) => {
        e.stopPropagation(); 
        const audio = audioRef.current;
        if (!audio) return;
        if (isPlaying) { audio.pause(); setIsPlaying(false); } 
        else { audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false)); }
    };

    if (isAdmin) return null;

    return (
        <>
            <audio ref={audioRef} src="/hacker_music.mp3" loop preload="auto" autoPlay />
            
            <button
                className="global-audio-btn flex items-center justify-center font-mono font-bold"
                onClick={togglePlay}
                style={{
                    position: 'fixed', bottom: '30px', left: '30px',
                    width: '50px', height: '50px',
                    background: 'black', color: '#00ff41',
                    border: '2px solid #00ff41',
                    boxShadow: isPlaying ? '0 0 15px rgba(0,255,65,0.4)' : 'none',
                    cursor: 'pointer', zIndex: 999998,
                    transition: 'all 0.3s',
                    fontSize: '1rem'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#003300'}
                onMouseOut={(e) => e.currentTarget.style.background = 'black'}
                title={isPlaying ? "MUTE_AUDIO" : "PLAY_AUDIO"}
            >
                {isPlaying ? '[ON]' : '[OFF]'}
            </button>
        </>
    );
}