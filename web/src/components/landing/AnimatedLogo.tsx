interface AnimatedLogoProps {
  className?: string;
}

export default function AnimatedLogo({ className = '' }: AnimatedLogoProps) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <h1 className="text-8xl font-bold tracking-tight flex items-center">
        <span className="text-[var(--accent)]">ECH</span>
        <span className="text-[var(--accent)] pulse-glow inline-block px-1">/</span>
        <span className="text-[var(--accent)]">O</span>
        <span
          className="cursor-blink text-[var(--accent)] ml-1"
          aria-hidden="true"
        >
          ▍
        </span>
      </h1>
    </div>
  );
}
