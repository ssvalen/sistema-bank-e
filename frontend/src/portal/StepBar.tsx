import Check from '@mui/icons-material/Check';
import Box from '@mui/material/Box';
import { color } from '../theme';

interface StepBarProps {
  label: string;
  steps: string[];
  current: number;
  /** Marca como terminado también el paso actual. */
  finished?: boolean;
  numbered?: boolean;
}

/** Avance en casillas, como las cuotas de un calendario. */
export function StepBar({ label, steps, current, finished = false, numbered = false }: StepBarProps) {
  return (
    <Box
      component="ol"
      aria-label={label}
      sx={{
        display: 'grid',
        gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`,
        gap: { xs: 0.75, md: 1 },
        m: 0,
        p: 0,
        listStyle: 'none',
      }}
    >
      {steps.map((name, index) => {
        const done = index < current || (finished && index === current);
        const active = index === current;
        return (
          <Box component="li" key={name} aria-current={active ? 'step' : undefined}>
            <Box
              aria-hidden="true"
              sx={{
                display: 'flex',
                alignItems: 'center',
                height: 32,
                px: 1,
                border: `1px solid ${done || active ? color.indigo600 : color.gray300}`,
                borderRadius: '4px',
                bgcolor: done ? color.indigo600 : active ? color.sky200 : '#ffffff',
                color: done ? '#ffffff' : 'text.primary',
                fontSize: '0.875rem',
                fontWeight: 650,
                ...(active && !done && { boxShadow: `inset 0 0 0 1px ${color.indigo900}`, borderColor: color.indigo900 }),
              }}
            >
              {done ? <Check sx={{ fontSize: 18 }} /> : numbered && index + 1}
            </Box>
            <Box
              sx={{
                mt: 0.75,
                fontSize: { xs: '0.8125rem', sm: '0.9375rem' },
                lineHeight: 1.3,
                fontWeight: active ? 650 : 400,
                color: active ? 'text.primary' : 'text.secondary',
              }}
            >
              {name}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
