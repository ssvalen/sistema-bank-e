import SvgIcon from '@mui/material/SvgIcon';
import { color } from '../theme';

/** Signo provisional de nueve cuadros, como un calendario de cuotas. */
export function BrandMark() {
  return (
    <SvgIcon viewBox="0 0 24 24">
      <path d="M1 1h6v6H1zM9 1h6v6H9zM17 1h6v6h-6zM1 9h6v6H1z" />
      <path fill={color.sky400} d="M9 9h6v6H9z" />
      <path
        fill="none"
        stroke="currentColor"
        opacity=".6"
        d="M17.5 9.5h5v5h-5zM1.5 17.5h5v5h-5zM9.5 17.5h5v5h-5zM17.5 17.5h5v5h-5z"
      />
    </SvgIcon>
  );
}
