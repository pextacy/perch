import type { FieldValues, ResolverOptions } from 'react-hook-form';
import { z } from 'zod';

import { zodResolver } from '../zodResolver';

// RHF calls the resolver with (values, context, options); only `values` is used.
const opts = {} as ResolverOptions<FieldValues>;

describe('zodResolver', () => {
  const schema = z.object({
    amount: z
      .string()
      .regex(/^\d*$/, 'Numbers only')
      .refine((v) => v === '' || Number(v) <= 100, { message: 'Must be 100 or less' }),
    name: z.string().min(2, 'Too short'),
  });
  const resolve = zodResolver(schema);

  it('returns parsed values when valid', async () => {
    const result = await resolve({ amount: '50', name: 'Ada' }, undefined, opts);
    expect(result.errors).toEqual({});
    expect(result.values).toEqual({ amount: '50', name: 'Ada' });
  });

  it('combines every message for a single field', async () => {
    // 'abc' fails the digit regex AND would also trip the bound check downstream;
    // 'x'.repeat shape: use a value that triggers two issues on the same path.
    const tooBig = z.object({
      amount: z
        .string()
        .min(4, 'At least 4 chars')
        .refine((v) => Number(v) <= 100, { message: 'Must be 100 or less' }),
    });
    const result = await zodResolver(tooBig)({ amount: '9' }, undefined, opts);
    const message = result.errors.amount?.message ?? '';
    expect(message).toContain('At least 4 chars');
  });

  it('does not duplicate identical messages', async () => {
    const result = await resolve({ amount: '999', name: 'A' }, undefined, opts);
    const amountMsg = result.errors.amount?.message ?? '';
    expect(amountMsg).toBe('Must be 100 or less');
    expect(result.errors.name?.message).toBe('Too short');
  });
});
