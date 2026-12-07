import { useEffect, useRef } from 'react';
import { string } from '../utils/pluck';
import '../thread.css';

/** A hairline along the top of its positioned parent. Cross it with a mouse and it rings like a string. */
const Rule = () => {
    const rule = useRef<SVGSVGElement>(null);
    useEffect(() => string(rule.current!), []);
    return (
        <svg ref={rule} className="rule" aria-hidden="true">
            <path />
        </svg>
    );
};

export default Rule;
