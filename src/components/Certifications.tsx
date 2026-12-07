import { CERTIFICATIONS } from './data';
import Section from './Section';
import { Rule } from '../features/thread';

const Certifications = () => {
    return (
        <Section id="certifications" title="Certifications">
            <ul className="rows rows--tight">
                {CERTIFICATIONS.map(c => (
                    <li className="row--split" key={c.name}>
                        <Rule />
                        <span className="mono num">{c.date}</span>
                        <p>{c.name}</p>
                    </li>
                ))}
            </ul>
        </Section>
    );
};

export default Certifications;
