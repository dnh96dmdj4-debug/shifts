'use client';
import { useFormStatus } from 'react-dom';
import { Button } from './index';
import type { ComponentProps } from 'react';

export function SubmitButton({ children, pendingText, ...p }: ComponentProps<typeof Button> & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || p.disabled} {...p}>
      {pending ? pendingText ?? 'Please wait' : children}
    </Button>
  );
}
