import { Reveal } from "@/components/motion/Reveal";

/**
 * Our story, on the main page. Dates and names are from the brand's own About page; the wording is from the
 * Client copy review by Niyatha Kaloor, 2026-12-05 (Gloveda.docx).
 */
const chapters = [
  {
    year: "1921",
    name: "Sri K. Neelakandan Vaidyar",
    role: "Founder",
    body: "With the blessings of Sree Narayana Guru, Arya Vaidya Vilasini Vaidya Sala is established in Kozhikode as a vaidyasala, preparing Ayurvedic medicines and treating patients.",
  },
  {
    year: "1960",
    name: "Sri K.N. Ramadas Vaidyar",
    role: "Successor",
    body: "His son, a gold medallist graduate of Kannur Ayurveda College, carried the practice forward while becoming known as a satirist in Kerala's socio-literary circles.",
  },
  {
    year: "Today",
    name: "Gloveda Herbals",
    body: "Founded and led by the third and fourth generations, Gloveda Herbals brings the same practice to everyday skin and hair care.",
  },
];

export function OurStory() {
  return (
    <section id="our-story" className="gl-section story" aria-labelledby="our-story-title">
      <div className="gl-container story__grid">
        <Reveal className="story__lead">
          <p className="story__name">Our story</p>
          <h2 id="our-story-title" className="story__title">
            The Vaidyars who built a century of healing
          </h2>
          <p className="story__intro">The expertise of three generations of physicians and the trust of millions, rooted in the ancient science of Ayurveda.</p>
        </Reveal>
        <ol className="story__timeline" role="list">
          {chapters.map((c, i) => (
            <li key={c.year}>
              <Reveal className="story__entry" delay={i * 0.08}>
                <p className="story__year">{c.year}</p>
                <div className="story__text">
                  <h3 className="story__person">{c.name}</h3>
                  {"role" in c ? <p className="story__role">{c.role}</p> : null}
                  <p className="story__body">{c.body}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
