'use client';

import {useSyncExternalStore} from 'react';

const lomeTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Lome',
  hour: '2-digit',
  minute: '2-digit',
});

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 20_000);
  return () => clearInterval(timer);
}

/** Les pages sont rendues à l'avance : l'heure ne peut venir que du navigateur. */
export function LomeClock() {
  const time = useSyncExternalStore(
    subscribe,
    () => lomeTime.format(new Date()),
    () => null,
  );

  // Vide, l'élément garde la largeur d'une heure : rien ne bouge quand elle arrive.
  return (
    <>
      Lomé <span className="empty:before:invisible empty:before:content-['00:00']">{time}</span>
    </>
  );
}
