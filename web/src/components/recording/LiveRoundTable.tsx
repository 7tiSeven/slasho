import RoundTable from '../roundtable/RoundTable';

interface LiveRoundTableProps {
  chairman: { name: string } | null;
  attendants: Array<{ position: number; name: string }>;
}

export default function LiveRoundTable({ chairman, attendants }: LiveRoundTableProps) {
  // Render read-only RoundTable (editable = false)
  // No-op handlers since this is read-only
  const handleChairmanChange = () => {};
  const handleAddAttendant = (_side: 'left' | 'right', _name: string) => {};
  const handleRemoveAttendant = () => {};

  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-full max-w-md">
        <RoundTable
          chairman={chairman}
          attendants={attendants}
          onChairmanChange={handleChairmanChange}
          onAddAttendant={handleAddAttendant}
          onRemoveAttendant={handleRemoveAttendant}
          editable={false}
        />
      </div>
    </div>
  );
}
