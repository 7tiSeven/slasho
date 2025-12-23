import { useState, useEffect } from 'react';

interface TypeInTextProps {
  text: string;
  speed?: number;
}

export default function TypeInText({ text, speed = 30 }: TypeInTextProps) {
  const [displayedText, setDisplayedText] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    setDisplayedText('');
    setCurrentIndex(0);
  }, [text]);

  useEffect(() => {
    if (currentIndex < text.length) {
      const timer = requestAnimationFrame(() => {
        const now = performance.now();
        const nextIndex = Math.min(
          text.length,
          currentIndex + 1
        );
        setDisplayedText(text.slice(0, nextIndex));
        setCurrentIndex(nextIndex);
      });

      const timeout = setTimeout(() => {}, speed);

      return () => {
        cancelAnimationFrame(timer);
        clearTimeout(timeout);
      };
    }
  }, [currentIndex, text, speed]);

  useEffect(() => {
    if (currentIndex >= text.length) return;

    const timeout = setTimeout(() => {
      setCurrentIndex((prev) => prev + 1);
    }, speed);

    return () => clearTimeout(timeout);
  }, [currentIndex, text.length, speed]);

  return (
    <span className="leading-relaxed" style={{ color: 'var(--fg)' }}>
      {displayedText}
    </span>
  );
}
