import type { ReactNode } from 'react';

/** Context hint for the current room / step, pinned to the bottom-right corner. */
export default function Hint({ children }: { children: ReactNode }) {
    return (
        <aside className="fixed right-3 bottom-3 max-w-[80vw] sm:right-6 sm:bottom-6 sm:max-w-sm rounded-md border-2 border-[#1d1d1f] bg-[#f7f5ef]/95 px-3 py-2 sm:px-5 sm:py-3 font-['Patrick_Hand',sans-serif] text-base text-[#1d1d1f] sm:text-xl shadow-md">
            {children}
        </aside>
    );
}
