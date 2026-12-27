import MissingPage from '@/components/MissingPage';
import { carsFor } from '@/lib/cars/catalogue';

/** Only for the rare case that a page itself finds nothing. Missing addresses are answered by proxy.ts. */
export default function NotFound() {
  return <MissingPage reason="page" offer="suscripcion" cars={carsFor('suscripcion').filter((car) => car.featured).slice(0, 3)} />;
}
