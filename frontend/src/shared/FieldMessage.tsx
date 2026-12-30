import WarningAmberOutlined from '@mui/icons-material/WarningAmberOutlined';
import Box from '@mui/material/Box';

/** Error de un campo, con icono para no depender del color. */
export function FieldMessage({ children }: { children: string }) {
  return (
    <Box component="span" sx={{ display: 'flex', gap: 0.75 }}>
      <WarningAmberOutlined sx={{ fontSize: 16, mt: '2px' }} />
      <span>{children}</span>
    </Box>
  );
}
