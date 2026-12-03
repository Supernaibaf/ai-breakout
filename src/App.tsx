import Hint from './drawing/Hint';
import MailboxArea from './mailbox-area/MailboxArea';
import Reception from './reception/Reception';
import Entry from './entry/Entry';

export default function App() {
    // Preview only, rooms are not linked yet: /#reception and /#mailbox-area show those rooms
    // (reload after changing the hash).
    if (location.hash === '#mailbox-area') {
        return (
            <main>
                <MailboxArea />
                <Hint>You reached the mailbox area. The janitor is guarding the elevator.</Hint>
            </main>
        );
    }
    if (location.hash === '#reception') {
        return (
            <main>
                <Reception />
            </main>
        );
    }
    return (
        <main>
            <Entry neonCode="987" />
            <Hint>You are a burglar breaking into Zühlke.</Hint>
        </main>
    );
}
