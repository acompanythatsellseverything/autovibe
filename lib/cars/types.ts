import type { z } from 'zod';
import type { carSchema } from './schema.mjs';

export type Car = z.infer<typeof carSchema>;
export type Offer = 'suscripcion' | 'compra' | 'empresas';
export type Prices = Car['prices'];
export type Picture = Car['pictures']['gallery'][number];
