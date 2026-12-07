import { EXPERIENCE } from './data';
import Section from './Section';
import { Rule } from '../features/thread';

const Experience = () => {
    return (
        <Section id="exp" title="Experience">
            <ul className="rows">
                {EXPERIENCE.map((r, i) => (
                    <li className="row--split" key={i}>
                        <Rule />
                        <span className="mono num">
                            {r.years} · {r.loc}
                        </span>
                        <div>
                            <h3 className="row__title">
                                {r.role} <span className="co">— {r.company}</span>
                            </h3>
                            <p className="row__desc">{r.note}</p>
                        </div>
                    </li>
                ))}
            </ul>
        </Section>
    );
};

export default Experience;
