import { useEffect, useRef, useState } from 'react';
import type { Backend } from '../net/backend';
import { type Host, runHost } from '../net/host';
import { type HandState, type Meta, type PublicState, paths, seatsFrom } from '../net/room';

/** Follows one room, and runs the dealer if this device created it. */
export function useRoom(backend: Backend, code: string) {
  const [hostId, setHostId] = useState<string | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [seats, setSeats] = useState<ReturnType<typeof seatsFrom>>([]);
  const [online, setOnline] = useState<Record<string, string>>({});
  const [game, setGame] = useState<PublicState | null>(null);
  const [hand, setHand] = useState<HandState | null>(null);
  const host = useRef<Host | null>(null);

  useEffect(() => {
    const p = paths(code);
    const parse = <T,>(set: (v: T | null) => void) => (json: string | null) => set(json ? (JSON.parse(json) as T) : null);
    const stops = [
      backend.watch(p.hostId, setHostId),
      backend.watch(p.meta, parse(setMeta)),
      backend.watchChildren(p.players, (c) => setSeats(seatsFrom(c))),
      backend.watchChildren(p.online, setOnline),
      backend.watch(p.public, parse(setGame)),
      backend.watch(`${p.hands}/${backend.uid}`, parse(setHand)),
      backend.presence(`${p.online}/${backend.uid}`),
    ];
    return () => stops.forEach((stop) => stop());
  }, [backend, code]);

  const isHost = hostId === backend.uid;
  useEffect(() => {
    if (!isHost) return;
    let cancelled = false;
    let mine: Host | null = null;
    void runHost(backend, code).then((h) => {
      if (cancelled) return h.stop();
      mine = host.current = h;
    });
    return () => {
      cancelled = true;
      mine?.stop();
      host.current = null;
    };
  }, [backend, code, isHost]);

  return { hostId, isHost, meta, seats, online, game, hand, host };
}
