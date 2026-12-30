import InputAdornment from '@mui/material/InputAdornment';
import TextField, { type TextFieldProps } from '@mui/material/TextField';
import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { afterPress } from './afterPress';
import { FieldMessage } from './FieldMessage';
import type { rules as buildRules } from './forms';

export type TextInputProps<T extends FieldValues> = Omit<
  TextFieldProps,
  'name' | 'value' | 'onChange' | 'onBlur' | 'error'
> & {
  control: Control<T>;
  name: FieldPath<T>;
  rules?: ReturnType<typeof buildRules>;
};

export function TextInput<T extends FieldValues>({
  control,
  name,
  rules,
  helperText,
  ...props
}: TextInputProps<T>) {
  const {
    field: { ref, ...field },
    fieldState: { error },
  } = useController({ control, name, rules });
  return (
    <TextField
      fullWidth
      {...props}
      {...field}
      onBlur={() => afterPress(field.onBlur)}
      inputRef={ref}
      error={Boolean(error)}
      helperText={error?.message ? <FieldMessage>{error.message}</FieldMessage> : helperText}
    />
  );
}

export function AmountInput<T extends FieldValues>(props: TextInputProps<T>) {
  return (
    <TextInput
      autoComplete="off"
      {...props}
      slotProps={{
        input: { startAdornment: <InputAdornment position="start">Q</InputAdornment> },
        htmlInput: { inputMode: 'decimal' },
      }}
    />
  );
}
