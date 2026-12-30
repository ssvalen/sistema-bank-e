import Box from '@mui/material/Box';
import type { IconComponent } from '../shared/icon';

/** Lista breve de avisos, cada uno con su icono. */
export function IconList({ items }: { items: { icon: IconComponent; text: string }[] }) {
  return (
    <Box component="ul" sx={{ display: 'grid', gap: 1.25, m: 0, p: 0, listStyle: 'none' }}>
      {items.map(({ icon: Icon, text }) => (
        <Box component="li" key={text} sx={{ display: 'flex', gap: 1.25 }}>
          <Icon sx={{ fontSize: 20, mt: '2px', color: 'primary.main' }} />
          <span>{text}</span>
        </Box>
      ))}
    </Box>
  );
}
