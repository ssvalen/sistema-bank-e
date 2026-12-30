import Add from '@mui/icons-material/Add';
import Check from '@mui/icons-material/Check';
import Close from '@mui/icons-material/Close';
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined';
import WarningAmberOutlined from '@mui/icons-material/WarningAmberOutlined';
import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { LoanDetail } from '../api/types';
import type { IconComponent } from '../shared/icon';
import { visuallyHidden } from '../shared/visuallyHidden';
import { color } from '../theme';
import {
  calendarInstallments,
  type CalendarEffect,
  type CalendarInstallment,
  type InstallmentKind,
} from './installments';

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const NARROW = '@container (max-width: 560px)';

// Cada estado cambia el borde, el relleno y el icono para no depender solo del color.
const KINDS: Record<InstallmentKind, { icon?: IconComponent; style: object }> = {
  paid: { icon: Check, style: { bgcolor: color.indigo600, border: `1px solid ${color.indigo600}`, color: '#ffffff' } },
  overdue: {
    icon: WarningAmberOutlined,
    style: { bgcolor: color.red50, border: `2px solid ${color.red600}`, color: color.red700 },
  },
  current: { icon: ScheduleOutlined, style: { bgcolor: color.sky200, border: `3px double ${color.indigo950}` } },
  covered: { icon: Add, style: { bgcolor: color.indigo950, border: `2px solid ${color.indigo950}`, color: '#ffffff' } },
  waived: {
    icon: Check,
    style: { bgcolor: color.sky100, border: `1px solid ${color.indigo600}`, color: color.indigo700 },
  },
  removed: {
    icon: Close,
    style: {
      bgcolor: color.gray100,
      border: `1px dashed ${color.gray500}`,
      color: color.gray600,
      textDecoration: 'line-through',
    },
  },
  later: { style: { bgcolor: '#ffffff', border: `1px solid ${color.gray400}` } },
};

const ROW = {
  display: 'grid',
  gridTemplateColumns: '40px repeat(12, minmax(0, 1fr))',
  gap: '4px',
  [NARROW]: { gridTemplateColumns: '32px repeat(12, minmax(0, 1fr))', gap: '3px' },
};

interface InstallmentCalendarProps extends CalendarEffect {
  loan: LoanDetail;
}

/** Cuotas por año y mes. Se entra con el tabulador y se recorre con las flechas. */
export function InstallmentCalendar({ loan, ...effect }: InstallmentCalendarProps) {
  const cells = calendarInstallments(loan, effect);
  const years = [...new Set(cells.map(({ year }) => year))];
  const grid = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const entry = cells.find(({ kind }) => kind === 'overdue' || kind === 'covered' || kind === 'current') ?? cells[0];
  const active = cells.find(({ number }) => number === focused) ?? entry;

  function move(event: KeyboardEvent) {
    const steps: Record<string, number> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: 12,
      ArrowUp: -12,
      Home: -cells.length,
      End: cells.length,
    };
    const step = steps[event.key];
    if (step === undefined || !active) return;
    event.preventDefault();
    const from = cells.indexOf(active);
    const vertical = Math.abs(step) === 12 && event.key.startsWith('Arrow');
    const target = cells[vertical ? from + step : Math.min(Math.max(from + step, 0), cells.length - 1)];
    if (target) grid.current?.querySelector<HTMLElement>(`[data-cuota="${target.number}"]`)?.focus();
  }

  return (
    <Box sx={{ containerType: 'inline-size' }}>
      <Box ref={grid} role="grid" aria-label="Calendario de cuotas" onKeyDown={move} sx={{ display: 'grid', gap: '4px' }}>
        <Box role="row" sx={ROW}>
          <span role="presentation" />
          {MONTHS.map((month, index) => (
            <Box
              key={month}
              role="columnheader"
              aria-colindex={index + 2}
              sx={{
                color: 'text.secondary',
                fontSize: '0.75rem',
                fontWeight: 600,
                textAlign: 'center',
                [NARROW]: { fontSize: '0.6875rem' },
              }}
            >
              {month[0]}
              <Box component="span" sx={{ [NARROW]: visuallyHidden }}>
                {month.slice(1)}
              </Box>
            </Box>
          ))}
        </Box>
        {years.map((year) => (
          <Box key={year} role="row" sx={ROW}>
            <Box
              role="rowheader"
              aria-colindex={1}
              sx={{ alignSelf: 'center', color: 'text.secondary', fontSize: '0.8125rem', fontWeight: 600 }}
            >
              {year}
            </Box>
            {cells
              .filter((cell) => cell.year === year)
              .map((cell) => (
                <Tooltip key={cell.number} title={cell.label}>
                  <Box
                    role="gridcell"
                    aria-label={cell.label}
                    aria-colindex={cell.month + 1}
                    data-cuota={cell.number}
                    tabIndex={cell === active ? 0 : -1}
                    onFocus={() => setFocused(cell.number)}
                    sx={{
                      position: 'relative',
                      gridColumn: cell.month + 1,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-end',
                      minHeight: years.length > 3 ? 34 : 42,
                      px: '5px',
                      py: '3px',
                      borderRadius: '4px',
                      fontSize: '0.8125rem',
                      fontWeight: 650,
                      cursor: 'default',
                      ...KINDS[cell.kind].style,
                      '&:focus-visible': { zIndex: 1 },
                      [NARROW]: {
                        flexDirection: 'column',
                        justifyContent: 'flex-start',
                        alignItems: 'center',
                        minHeight: 42,
                        px: 0,
                        pt: '2px',
                        fontSize: '0.75rem',
                        lineHeight: 1.4,
                      },
                    }}
                  >
                    <Box component="span" sx={{ alignSelf: 'flex-start', [NARROW]: { alignSelf: 'center' } }}>
                      {cell.number}
                    </Box>
                    <KindIcon kind={cell.kind} />
                    {cell.paidFraction > 0 && <PartialStripe fraction={cell.paidFraction} />}
                  </Box>
                </Tooltip>
              ))}
          </Box>
        ))}
      </Box>
      <Legend cells={cells} />
    </Box>
  );
}

function KindIcon({ kind }: { kind: InstallmentKind }) {
  const Icon = KINDS[kind].icon;
  return Icon ? <Icon sx={{ fontSize: 13 }} /> : null;
}

function PartialStripe({ fraction }: { fraction: number }) {
  return (
    <Box
      component="span"
      sx={{
        position: 'absolute',
        left: 0,
        bottom: 0,
        height: 6,
        width: `${fraction * 100}%`,
        bgcolor: 'primary.main',
        [NARROW]: { height: 4 },
      }}
    />
  );
}

function Legend({ cells }: { cells: CalendarInstallment[] }) {
  const count = (kind: InstallmentKind) => cells.filter((cell) => cell.kind === kind).length;
  const partial = cells.filter(({ paidFraction }) => paidFraction > 0).length;
  const [paid, waived, covered] = [count('paid'), count('waived'), count('covered')];
  const [overdue, removed, later] = [count('overdue'), count('removed'), count('later')];
  return (
    <Box
      component="ul"
      aria-label="Resumen de cuotas"
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: { xs: '6px 14px', md: '6px 18px' },
        m: 0,
        mt: 1.75,
        p: 0,
        listStyle: 'none',
        color: 'text.secondary',
        fontSize: '0.8125rem',
      }}
    >
      {paid > 0 && <LegendItem kind="paid">{plural(paid, 'pagada', 'pagadas')}</LegendItem>}
      {waived > 0 && (
        <LegendItem kind="waived">{plural(waived, 'pagada', 'pagadas')} con interés condonado</LegendItem>
      )}
      {covered > 0 && <LegendItem kind="covered">{covered} que cubre este pago</LegendItem>}
      {overdue > 0 && <LegendItem kind="overdue">{plural(overdue, 'vencida', 'vencidas')}</LegendItem>}
      {partial > 0 && (
        <LegendItem kind="later" stripe>
          {partial} con pago parcial
        </LegendItem>
      )}
      {count('current') > 0 && <LegendItem kind="current">Cuota en curso</LegendItem>}
      {removed > 0 && <LegendItem kind="removed">{removed} que {removed === 1 ? 'desaparece' : 'desaparecen'}</LegendItem>}
      {later > 0 && <LegendItem kind="later">{plural(later, 'siguiente', 'siguientes')}</LegendItem>}
    </Box>
  );
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

function LegendItem({ kind, stripe, children }: { kind: InstallmentKind; stripe?: boolean; children: ReactNode }) {
  return (
    <Box component="li" sx={{ display: 'flex', alignItems: 'center', gap: 0.875 }}>
      <Box
        component="span"
        aria-hidden="true"
        sx={{
          position: 'relative',
          display: 'grid',
          placeItems: 'center',
          width: 22,
          height: 20,
          borderRadius: '4px',
          color: 'text.primary',
          ...KINDS[kind].style,
        }}
      >
        <KindIcon kind={kind} />
        {stripe && <PartialStripe fraction={0.5} />}
      </Box>
      <span>{children}</span>
    </Box>
  );
}
