import Box from '@mui/material/Box';
import { AllocationTable, type AllocationTableProps } from './AllocationTable';

/** Distribución plegada, para una liquidación que cubre muchas cuotas. */
export function AllocationDetails(props: AllocationTableProps) {
  return (
    <Box
      component="details"
      sx={{ '& summary': { py: 0.5, mb: 0.5, cursor: 'pointer', color: 'primary.main', fontWeight: 600 } }}
    >
      <summary>Ver la distribución por cuota ({props.allocations.length})</summary>
      <AllocationTable {...props} />
    </Box>
  );
}
