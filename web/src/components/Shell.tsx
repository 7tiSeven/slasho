import React from 'react';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';

interface ShellProps {
  children: React.ReactNode;
  rightPanel?: React.ReactNode;
}

export default function Shell({ children, rightPanel }: ShellProps) {
  return (
    <div className="flex h-screen w-screen overflow-hidden">
      {/* Left Rail */}
      <aside
        className="w-16 flex flex-col items-center py-6 border-r"
        style={{ borderColor: 'var(--border)' }}
      >
        <Logo />
        <div className="flex-1" />
        <ThemeToggle />
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">{children}</main>

      {/* Right Panel */}
      {rightPanel && (
        <aside
          className="w-96 border-l overflow-auto"
          style={{ borderColor: 'var(--border)' }}
        >
          {rightPanel}
        </aside>
      )}
    </div>
  );
}
