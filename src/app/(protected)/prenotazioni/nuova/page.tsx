import { Suspense } from 'react';
import NewBookingClient from './NewBookingClient';

export const metadata = { title: 'Nuova prenotazione' };

export default function NuovaPrenotazionePage() {
  return (
    <Suspense>
      <NewBookingClient />
    </Suspense>
  );
}
