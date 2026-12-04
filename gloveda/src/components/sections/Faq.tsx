import { Reveal } from "@/components/motion/Reveal";
import { JsonLd } from "@/lib/seo";
import { EXPERIENCE_URL, FOUNDED, reviveUrl, shopUrl } from "@/lib/site";

/**
 * Plain answers to the questions people ask about Gloveda, for visitors and for answer engines. Every
 * answer restates a fact already published on this site or its houses' sites; nothing new is claimed.
 * Each answer is visible (opened by a click), and the FAQPage data below repeats the same text word for
 * word, as structured data must match what the page shows.
 */
type Faq = { q: string; a: string; links?: { label: string; href: string }[] };

const faqs: Faq[] = [
  {
    q: "What is Gloveda?",
    a: `Gloveda is the family of Ayurvedic brands from Arya Vaidya Vilasini Vaidya Sala, established in Kozhikode, Kerala, in ${FOUNDED}. It has three houses: Gloveda Herbals for skincare and hair care, Gloveda Experience for hotels and wellness properties, and Gloveda Revive for skin and hair clinics.`,
  },
  {
    q: "Who makes Gloveda products?",
    a: "Every formula comes from the Vaidya Sala's own Ayurvedic physicians, and is made under its own roof.",
  },
  {
    q: "What is the difference between Gloveda Herbals, Experience and Revive?",
    a: "Gloveda Herbals sells Ayurvedic face, hair and body care for use at home. Gloveda Experience is a chain of luxury Ayur-Medi cosmetic clinics in standalone destinations, five-star properties and high-end Ayurvedic resorts. Gloveda Revive is a chain of Ayur-Medi cosmetic clinics, run as standalone clinics or within premium Ayurvedic hospitals and treatment centres.",
  },
  {
    q: "Where are the Gloveda Revive clinics?",
    a: "Revive clinics are in Kozhikode and Kannur, and Revive treatments are also offered in partner centres.",
    links: [{ label: "Find a Revive clinic", href: reviveUrl("/clinics") }],
  },
  {
    q: "Where can I buy Gloveda products?",
    a: "From the Gloveda Herbals shop, which sells the full range of face, hair and body care.",
    links: [{ label: "Visit the shop", href: shopUrl("/collections/all") }],
  },
  {
    q: "How can my business partner with Gloveda?",
    a: "Hotels, resorts and wellness properties partner through Gloveda Experience. Salons, spas, Ayurveda centres and hospitals can run a Revive clinic or add a Revive treatment room through Gloveda Revive.",
    links: [
      { label: "Partner with Gloveda Experience", href: EXPERIENCE_URL },
      { label: "Partner with Gloveda Revive", href: reviveUrl("/#partner") },
    ],
  },
];

const data = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

export function Faq() {
  return (
    <section id="questions" className="gx-band faq" aria-labelledby="faq-title">
      <div className="gl-container faq__grid">
        <Reveal className="gx-stack faq__head">
          <p className="gx-label">Questions</p>
          <h2 id="faq-title" className="gx-title">
            About Gloveda
          </h2>
        </Reveal>
        <div className="faq__list">
          {faqs.map((f) => (
            <details key={f.q} className="faq__item">
              <summary className="faq__q">{f.q}</summary>
              <div className="faq__a">
                <p>{f.a}</p>
                {f.links ? (
                  <p className="faq__links">
                    {f.links.map((l) => (
                      <a key={l.href} className="gl-link" href={l.href}>
                        {l.label}
                      </a>
                    ))}
                  </p>
                ) : null}
              </div>
            </details>
          ))}
        </div>
      </div>
      <JsonLd data={data} />
    </section>
  );
}
