import DensitySmall from '@mui/icons-material/DensitySmall';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import LinearProgress from '@mui/material/LinearProgress';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import type { ReactNode } from 'react';
import { useOutletContext } from 'react-router';
import type { ClientListContext } from '../clients/clientList';
import { color } from '../theme';

/** Filtros y acciones sobre una tabla. En teléfono se apilan. */
export function ListTools({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        alignItems: { xs: 'stretch', md: 'center' },
        gap: 1.5,
        px: { xs: 2, lg: 2.25 },
        py: 1.25,
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      {children}
    </Box>
  );
}

interface FilterGroupProps<Value extends string> {
  label: string;
  value: Value;
  options: { value: Value; label: string; count: number; disabled?: boolean }[];
  onChange: (value: Value) => void;
}

/** Filtro de una sola opción, con la cantidad de cada una. */
export function FilterGroup<Value extends string>({ label, value, options, onChange }: FilterGroupProps<Value>) {
  return (
    <ToggleButtonGroup
      exclusive
      value={value}
      aria-label={label}
      onChange={(_, next: Value | null) => next && onChange(next)}
    >
      {options.map((option) => (
        <ToggleButton key={option.value} value={option.value} disabled={option.disabled}>
          {option.label} ({option.count})
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

/** Alterna la vista compacta, común a todas las tablas. */
export function DenseButton() {
  const { dense, setDense } = useOutletContext<ClientListContext>();
  return (
    <Button
      variant="outlined"
      size="small"
      startIcon={<DensitySmall />}
      aria-pressed={dense}
      onClick={() => setDense(!dense)}
      sx={{
        display: { xs: 'none', md: 'inline-flex' },
        flex: 'none',
        ml: 'auto',
        '&[aria-pressed=true]': { bgcolor: color.indigo100 },
      }}
    >
      Vista compacta
    </Button>
  );
}

/** Ocupa siempre el mismo lugar para que la tabla no salte. */
export function UpdatingBar({ active, label }: { active: boolean; label: string }) {
  return (
    <Box sx={{ height: 3, mb: '-3px', position: 'relative', zIndex: 3 }}>
      {active && <LinearProgress aria-label={label} sx={{ height: 3 }} />}
    </Box>
  );
}
