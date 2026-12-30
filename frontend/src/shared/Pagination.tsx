import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';

interface PaginationProps {
  page: number;
  size: number;
  total: number;
  /** Tamaños que se pueden elegir. Sin ellos el tamaño es fijo. */
  sizes?: number[];
  onChange: (next: { page: number; size: number }) => void;
}

/** Pie de una lista dividida en páginas. */
export function Pagination({ page, size, total, sizes, onChange }: PaginationProps) {
  const first = Math.min(page * size + 1, total);
  const last = Math.min((page + 1) * size, total);
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: { xs: 'space-between', md: 'flex-end' },
        gap: '8px 16px',
        px: { xs: 2, lg: 2.25 },
        py: 1,
        borderTop: 1,
        borderColor: 'divider',
        color: 'text.secondary',
      }}
    >
      {sizes && (
        <TextField
          select
          label="Filas por página"
          value={size}
          onChange={(event) => onChange({ page: 0, size: Number(event.target.value) })}
          sx={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 1,
            '& .MuiInputLabel-root': { mb: 0, fontWeight: 400, color: 'text.secondary' },
            '& .MuiInputBase-root': { minHeight: { xs: 44, md: 32 } },
            '& .MuiSelect-select': { py: '4px' },
          }}
        >
          {sizes.map((value) => (
            <MenuItem key={value} value={value}>
              {value}
            </MenuItem>
          ))}
        </TextField>
      )}
      <span>
        {first} a {last} de {total}
      </span>
      <Box sx={{ display: 'flex', gap: 0.5 }}>
        <Button
          size="small"
          variant="outlined"
          startIcon={<ChevronLeft />}
          disabled={page === 0}
          onClick={() => onChange({ page: page - 1, size })}
        >
          Anterior
        </Button>
        <Button
          size="small"
          variant="outlined"
          endIcon={<ChevronRight />}
          disabled={last >= total}
          onClick={() => onChange({ page: page + 1, size })}
        >
          Siguiente
        </Button>
      </Box>
    </Box>
  );
}
