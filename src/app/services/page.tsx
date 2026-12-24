import Brief from './Brief'

export const metadata = {
  title: 'AI Automation, Chatbots & Social Media Services',
  description: 'Explore custom AI agents, business workflow automation, chatbots, social media scheduling and web development. Request a scoped pilot from Nexora AI.',
  alternates: { canonical: '/services' },
  openGraph: {
    title: 'AI Automation Services | Nexora AI',
    description: 'Practical AI agents, workflow automation, chatbots and social media systems for growing businesses.',
    url: '/services',
    siteName: 'Nexora AI',
    images: [{url:'/opengraph-image', width:1200, height:630, alt:'Nexora AI for Facebook and Instagram'}],
    type: 'website',
  },
}

const services = [
  {
    title: 'AI agents and chatbots',
    description: 'Design bounded assistants that answer from approved business information, qualify enquiries and hand sensitive decisions to a person.',
    terms: 'Custom AI agents, AI chatbots, customer support automation',
  },
  {
    title: 'Business workflow automation',
    description: 'Connect repetitive business steps, forms and tools into clearer workflows with human approval where it matters.',
    terms: 'Business process automation, workflow integrations, API automation',
  },
  {
    title: 'Social media content workflows',
    description: 'Prepare campaign copy, captions and creative drafts, then organize approved Facebook and Instagram content for publishing.',
    terms: 'Social media automation, content scheduling, campaign workflows',
  },
  {
    title: 'Websites and web applications',
    description: 'Build or improve responsive business websites and web apps with practical forms, dashboards and integrations.',
    terms: 'Business website development, web application development',
  },
]

const faqs = [
  {
    question: 'What happens after I send an enquiry?',
    answer: 'The project brief is sent to the private Nexora owner inbox. The scope, access requirements, timeline and price are discussed before any work begins.',
  },
  {
    question: 'Do you work with every business type?',
    answer: 'The best starting point is a clearly defined workflow or customer problem. Send a short description and Nexora can review whether it is a suitable fit.',
  },
  {
    question: 'Will an AI system make every decision automatically?',
    answer: 'No. Sensitive actions, publishing approvals and business-critical decisions should use clear rules and human review. Automation is designed around the agreed level of control.',
  },
  {
    question: 'Do I need to share passwords in the enquiry form?',
    answer: 'No. Never submit passwords, API keys or account credentials through the public form. Any required access should be arranged through a secure, agreed process.',
  },
]

const serviceSchema = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  name: 'Nexora AI',
  url: 'https://nexora-ai-lemon-gamma.vercel.app/services',
  description: 'Custom AI agents, workflow automation, chatbots, social media content workflows and business web development.',
  areaServed: 'Worldwide',
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'AI and digital automation services',
    itemListElement: services.map((service) => ({
      '@type': 'OfferCatalog',
      name: service.title,
      description: service.description,
    })),
  },
}

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((faq) => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: { '@type': 'Answer', text: faq.answer },
  })),
}

export default function Services() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10 text-zinc-100">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      <a href="/" className="font-bold tracking-widest text-amber-300">← NEXORA AI</a>

      <section className="mt-14 max-w-4xl space-y-6">
        <p className="text-amber-200 text-sm font-semibold tracking-widest">AI AUTOMATION & DIGITAL SERVICES</p>
        <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight leading-tight">
          Practical AI systems that help your business move faster.
        </h1>
        <p className="max-w-3xl text-lg leading-relaxed text-zinc-300">
          From customer-facing AI assistants to social media workflows and business websites,
          Nexora helps turn repetitive tasks into organized, reviewable systems. Start with one
          clear business problem and a small, agreed pilot.
        </p>
        <a href="#enquiry" className="inline-flex rounded-xl bg-amber-300 px-6 py-3 font-bold text-black">
          Discuss your project →
        </a> <a href="/portfolio" className="inline-block px-3 py-3 text-amber-200 underline">Try Uzma’s demos →</a> <a className="inline-block p-3 text-amber-200 underline" href="/case-studies">Case studies →</a>
      </section>

      <section className="mt-16 grid gap-5 sm:grid-cols-2" aria-label="Nexora services">
        {services.map((service) => (
          <article key={service.title} className="rounded-2xl border border-amber-300/20 bg-zinc-900 p-6">
            <h2 className="text-xl font-bold text-amber-100">{service.title}</h2>
            <p className="mt-3 leading-relaxed text-zinc-300">{service.description}</p>
            <p className="mt-4 text-xs text-zinc-500">{service.terms}</p>
          </article>
        ))}
      </section>

      <section className="mt-16 grid gap-10 lg:grid-cols-2">
        <div className="space-y-5">
          <h2 className="text-2xl font-bold">A clear, low-risk way to start</h2>
          <ol className="list-decimal space-y-3 pl-5 text-zinc-300">
            <li>Describe the business problem and the tools you currently use.</li>
            <li>Review the proposed workflow, access needs, scope and price.</li>
            <li>Agree on a small pilot with measurable acceptance criteria.</li>
            <li>Test the result before discussing a wider rollout.</li>
          </ol>
          <p className="text-sm text-zinc-400">
            No public email address or phone number is required. Your enquiry is routed to the
            private owner inbox. Do not include passwords, API keys or account credentials.
          </p>
        </div>

        <section id="enquiry" className="scroll-mt-8 rounded-3xl border border-amber-300/25 bg-zinc-900 p-6 sm:p-9">
          <h2 className="mb-3 text-2xl font-bold">Tell us what you want to improve</h2>
          <p className="mb-6 text-sm leading-relaxed text-zinc-400">
            Share a short brief and an email address for a reply. The project owner will review
            the request and discuss the next step.
          </p>
          <Brief />
        </section>
      </section>

      <section className="mt-16 max-w-4xl space-y-6">
        <h2 className="text-2xl font-bold">Frequently asked questions</h2>
        {faqs.map((faq) => (
          <article key={faq.question} className="border-b border-zinc-800 pb-5">
            <h3 className="font-semibold text-amber-100">{faq.question}</h3>
            <p className="mt-2 leading-relaxed text-zinc-300">{faq.answer}</p>
          </article>
        ))}
      </section>

      <footer className="mt-16 border-t border-zinc-800 pt-6 text-sm text-zinc-500">
        <a href="/" className="text-amber-200 underline">Explore the Nexora AI platform</a>
      </footer>
    </main>
  )
}
