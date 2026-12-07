import type { ReactNode } from 'react';
import { Rule } from '../features/thread';

interface Section {
    id: string;
    title: string;
    /** The last one: the thread stops at its node. */
    end?: boolean;
    children: ReactNode;
}

/** One stop on the thread: a rule across the page, a label hung on its node, and the content beside it. */
const Section = ({ id, title, end, children }: Section) => {
    return (
        <section className={`sec${end ? ' sec--end' : ''}`} id={id}>
            <Rule />
            <header className="sec__label">
                <i className="node" aria-hidden="true" />
                {/* Its number comes from a CSS counter, so reordering sections renumbers them. */}
                <span className="mono" aria-hidden="true" />
                <h2 className="sec__title">{title}</h2>
            </header>
            <div className="sec__body">{children}</div>
        </section>
    );
};

export default Section;
