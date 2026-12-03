import { useState } from 'react';
import Hint from './drawing/Hint';
import MailboxArea from './mailbox-area/MailboxArea';
import Reception from './reception/Reception';
import Entry from './entry/Entry';

type Room = 'entry' | 'reception' | 'mailbox-area';

/** Room to start in: /#reception and /#mailbox-area open those rooms directly. */
function roomFromHash(): Room {
    if (location.hash === '#mailbox-area') {
        return 'mailbox-area';
    }
    return location.hash === '#reception' ? 'reception' : 'entry';
}

export default function App() {
    // Walking through a room's opened door leads to the next room: entry → reception → mailbox area.
    const [room, setRoom] = useState<Room>(roomFromHash);
    const [walkedIn, setWalkedIn] = useState(false);

    function walkInto(next: Room) {
        history.replaceState(null, '', `#${next}`);
        setWalkedIn(true);
        setRoom(next);
    }

    /** After walking through a door, the new room fades in out of the door's light. */
    function fadeIn(element: HTMLElement | null) {
        if (walkedIn) {
            element?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-out' });
        }
    }

    if (room === 'mailbox-area') {
        return (
            <main key="mailbox-area" ref={fadeIn}>
                <MailboxArea />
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
    return (
        <main key="entry">
            <Entry neonCode="987" onEnter={() => walkInto('reception')} />
            <Hint>You are a burglar breaking into Zühlke.</Hint>
        </main>
    );
}
