import { useNavigate } from 'react-router-dom';

export default function Logo() {
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate('/')}
      className="text-2xl font-bold tracking-tight transition-colors duration-150"
      style={{ color: 'var(--accent)' }}
      aria-label="ECH/O Home"
    >
      /O
    </button>
  );
}
