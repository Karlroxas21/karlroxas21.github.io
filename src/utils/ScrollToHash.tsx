import { useEffect } from 'react';
import { useLocation } from 'react-router';

export function ScrollToHash() {
    const { hash, key } = useLocation();

    // `key` changes on every navigation, so clicking the same section link twice scrolls twice.
    useEffect(() => {
        if (hash) {
            const element = document.getElementById(hash.replace('#', ''));
            if (element) {
                element.scrollIntoView({ behavior: 'smooth' });
            }
        }
    }, [hash, key]);

    return null;
}
