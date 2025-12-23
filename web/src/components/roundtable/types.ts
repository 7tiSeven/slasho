export interface Chairman {
  name: string;
}

export interface Attendant {
  name: string;
  position: number;
}

export interface RoundTableProps {
  chairman: Chairman | null;
  attendants: Attendant[];
  onChairmanChange: (name: string | null) => void;
  onAddAttendant: (side: 'left' | 'right', name: string) => void;
  onRemoveAttendant: (position: number) => void;
  editable?: boolean;
}

export interface TableSeatProps {
  x: number;
  y: number;
  name: string;
  isChairman?: boolean;
  editable?: boolean;
  onClick?: () => void;
}

export interface AddSeatButtonProps {
  x: number;
  y: number;
  side: 'left' | 'right';
  disabled?: boolean;
  onClick: () => void;
}

export interface AttendantInputProps {
  isOpen: boolean;
  side: 'left' | 'right';
  onConfirm: (name: string) => void;
  onCancel: () => void;
}
