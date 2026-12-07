import { useEffect, useRef } from 'react';
import { createKnot } from '../utils/knot';
import '../thread.css';

/**
 * The tangle behind a page's opening. It fills its positioned parent, which must hold a
 * `[data-thread-end]` element: the spot where the red thread comes out of the knot.
 */
const Knot = ({ lost = false }: { lost?: boolean }) => {
    const canvas = useRef<HTMLCanvasElement>(null);
    useEffect(() => createKnot(canvas.current!, lost), [lost]);
    return <canvas ref={canvas} className="knot" aria-hidden="true" />;
};

export default Knot;
