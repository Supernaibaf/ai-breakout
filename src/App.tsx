import Hint from './room1/Hint';
import Room1 from './room1/Room1';

export default function App() {
    return (
        <main>
            <Room1 lightsOn={true} neonCode="987" />
            <Hint>You are a burglar breaking into Zühlke.</Hint>
        </main>
    );
}
