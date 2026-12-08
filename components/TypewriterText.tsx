"use client";

import { useState, useEffect, useMemo } from "react";

export default function TypewriterText({ words }: { words: string[] }) {
  const wordsKey = JSON.stringify(
    Array.isArray(words)
      ? words.filter((w) => typeof w === "string" && w.length > 0)
      : []
  );

  const validWords = useMemo<string[]>(() => {
    try {
      const parsed = JSON.parse(wordsKey) as string[];
      return parsed.length > 0 ? parsed : ["Developer"];
    } catch {
      return ["Developer"];
    }
  }, [wordsKey]);

  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [currentText, setCurrentText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const typeSpeed = 100;
    const deleteSpeed = 50;
    const delayBetweenWords = 2000;

    const safeIndex = currentWordIndex % validWords.length;
    const currentWord = validWords[safeIndex];

    let innerTimeout: ReturnType<typeof setTimeout> | undefined;

    const timeout = setTimeout(
      () => {
        if (!isDeleting) {
          if (currentText === currentWord) {
            innerTimeout = setTimeout(
              () => setIsDeleting(true),
              delayBetweenWords
            );
          } else {
            setCurrentText(currentWord.substring(0, currentText.length + 1));
          }
        } else if (currentText === "") {
          setIsDeleting(false);
          setCurrentWordIndex((prev) => (prev + 1) % validWords.length);
        } else {
          setCurrentText(currentWord.substring(0, currentText.length - 1));
        }
      },
      isDeleting ? deleteSpeed : typeSpeed
    );

    return () => {
      clearTimeout(timeout);
      if (innerTimeout) clearTimeout(innerTimeout);
    };
  }, [currentText, isDeleting, currentWordIndex, validWords]);

  return (
    <span style={{ color: "#00ff41", fontWeight: "bold" }}>
      {currentText}
      <span className="animate-pulse" style={{ color: "#008f11" }}>
        _
      </span>
    </span>
  );
}
