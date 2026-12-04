import { useState } from 'react';
import Hint from './drawing/Hint';
import MailboxArea from './mailbox-area/MailboxArea';
import Reception from './reception/Reception';
import Entry from './entry/Entry';
import Home from './home/Home';
import Fnc from './fnc/Fnc.tsx';
import EndRoom, { type Outcome } from './end/EndRoom';

type Room = 'home' | 'entry' | 'reception' | 'mailbox-area' | 'fnc' | Outcome;

/** Room to start in: the home screen, unless /#entry, /#reception, /#mailbox-area or /#fnc opens a room directly. */
function roomFromHash(): Room {
    switch (location.hash) {
        case '#entry':
            return 'entry';
        case '#reception':
            return 'reception';
        case '#mailbox-area':
            return 'mailbox-area';
        case '#fnc':
            return 'fnc';
        default:
            return 'home';
    }
}

export default function App() {
    // Home screen → entry; walking through a room's opened door leads to the next room: entry → reception → mailbox area → fnc.
    const [room, setRoom] = useState<Room>(roomFromHash);
    const [walkedIn, setWalkedIn] = useState(false);

    function walkInto(next: Room) {
        history.replaceState(null, '', `#${next}`);
        setWalkedIn(true);
        setRoom(next);
    }

    /** After walking through a door, the new room fades in out of the door's light. */
    function fadeIn(element: HTMLElement | null) {
        if (walkedIn && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            element?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-out' });
        }
    }

    if (room === 'won' || room === 'lost') {
        return (
            <main key="end">
                <EndRoom outcome={room} />
            </main>
        );
    }
    if (room === 'fnc') {
        return (
            <main key="fnc" ref={fadeIn}>
                <Fnc onEnd={setRoom} />
                <Hint>You reached Finance & Controlling. Find the treasure and get out of there.</Hint>
            </main>
        );
    }
    if (room === 'mailbox-area') {
        return (
            <main key="mailbox-area" ref={fadeIn}>
                <MailboxArea onEnter={() => walkInto('fnc')} />
                <Hint>You reached the mailbox area. The janitor is guarding the elevator.</Hint>
            </main>
        );
    }
    if (room === 'reception') {
        return (
            <main key="reception" ref={fadeIn}>
                <Reception onEnter={() => walkInto('mailbox-area')} />
            </main>
        );
    }
    if (room === 'home') {
        return (
            <main key="home">
                {/* The entry is skipped for now: PLAY goes straight to the reception (/#entry still opens it) */}
                <Home onStart={() => walkInto('reception')} />
            </main>
        );
    }
    return (
        <main key="entry" ref={fadeIn}>
            <Entry neonCode="987" onEnter={() => walkInto('reception')} />
            <Hint>You are a burglar breaking into Zelkea.</Hint>
        </main>
    );
}
