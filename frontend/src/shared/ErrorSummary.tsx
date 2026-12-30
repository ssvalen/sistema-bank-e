import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';

interface ErrorSummaryProps<Name extends string> {
  fields: { name: Name; label: string }[];
  onSelect: (name: Name) => void;
  title?: string;
}

/** Lista los campos por corregir y lleva a cada uno. Cada campo ya anuncia su propio error. */
export function ErrorSummary<Name extends string>({ fields, onSelect, title }: ErrorSummaryProps<Name>) {
  if (fields.length === 0) return null;
  return (
    <Alert severity="error" role="region" aria-label="Datos por corregir">
      <AlertTitle>
        {title ??
          (fields.length === 1 ? 'Revise 1 dato antes de guardar' : `Revise ${fields.length} datos antes de guardar`)}
      </AlertTitle>
      <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
        {fields.map(({ name, label }) => (
          <li key={name}>
            <Link component="button" type="button" color="inherit" onClick={() => onSelect(name)} sx={{ py: 0.25 }}>
              {label}
            </Link>
          </li>
        ))}
      </Box>
    </Alert>
  );
}
