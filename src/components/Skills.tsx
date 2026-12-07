import { SKILLS } from './data';
import Section from './Section';
import { Rule } from '../features/thread';

const Skills = () => {
    return (
        <Section id="skills" title="Skills">
            <ul className="rows rows--tight">
                {SKILLS.map(g => (
                    <li className="row--split" key={g.label}>
                        <Rule />
                        <span className="mono">{g.label}</span>
                        <p>{g.items.join(', ')}</p>
                    </li>
                ))}
            </ul>
        </Section>
    );
};

export default Skills;
