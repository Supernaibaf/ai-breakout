import Hint from './drawing/Hint';
import Reception from './reception/Reception';
import Entry from './entry/Entry';

export default function App() {
    // Preview only, rooms are not linked yet: /#reception shows the reception (reload after changing the hash).
    if (location.hash === '#reception') {
        return (
            <main>
                <Reception />
                <Hint>You made it into the reception. The office doors need a badge.</Hint>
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
