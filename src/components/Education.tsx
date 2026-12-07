import { EDUCATION } from './data';
import Section from './Section';
import { Rule } from '../features/thread';

const Education = () => {
    return (
        <Section id="education" title="Education">
            <ul className="rows">
                {EDUCATION.map(e => (
                    <li className="row--split" key={e.institution}>
                        <Rule />
                        <span className="mono num">
                            {e.years} · {e.loc}
                        </span>
                        <div>
                            <h3 className="row__title">
                                {e.institution} <span className="co">— {e.area}</span>
                            </h3>
                            {e.highlights.map(h => (
                                <p className="row__desc" key={h}>
                                    {h}
                                </p>
                            ))}
                        </div>
                    </li>
                ))}
            </ul>
        </Section>
    );
};

export default Education;
