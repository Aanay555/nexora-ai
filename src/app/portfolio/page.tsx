import Lettings from './Lettings'
import Support from './Support'
export const metadata={title:'Uzma | AI automation portfolio',description:'Try Uzma’s customer support and UK property demos and see her social publishing workflow.',alternates:{canonical:'/portfolio'},openGraph:{url:'/portfolio',title:'Uzma | AI automation portfolio',description:'Try interactive shop and property demos.',images:['/opengraph-image']}}
export default function Portfolio(){
 return <main className="min-h-screen bg-[#071917] text-[#f8f5eb]">
 <div className="mx-auto max-w-5xl px-5 pb-20 sm:px-10">
 <nav className="flex items-center justify-between border-b border-white/15 py-6 text-sm"><a href="/" className="font-bold tracking-widest text-amber-200">NEXORA AI</a><a href="/services#enquiry">Discuss a project ↗</a></nav>
 <header className="py-14 sm:py-20">
 <p className="text-xs font-semibold uppercase tracking-[.2em] text-emerald-200">Uzma · AI Forward Deployed Engineer</p>
 <h1 className="my-6 max-w-3xl text-5xl font-semibold leading-[1.06] tracking-tight sm:text-7xl">What can your team <span className="font-serif font-normal italic text-amber-200">stop doing by hand?</span></h1>
 <p className="max-w-xl text-lg leading-relaxed text-stone-300">I build tools for small teams that answer routine questions, flag exceptions and publish approved content. Try the shop assistant below or explore my publishing workflow.</p>
 <div className="mt-7 flex flex-wrap items-center gap-6"><a className="rounded-full bg-amber-200 px-5 py-3 font-semibold text-black" href="#demo">Shop assistant ↓</a><a href="#property" className="underline underline-offset-4">Real estate demo ↓</a><a href="/case-studies" className="text-amber-200 underline">Read case studies →</a><a href="#nexora" className="underline underline-offset-4">See Nexora in action</a></div>
 </header>
 <Support/>
 <Lettings/>
 <section id="nexora" className="my-14 grid gap-7 border-y border-white/15 py-12 sm:grid-cols-2">
 <div><p className="text-sm text-emerald-200">Own product · Live workflow</p><h2 className="mt-3 text-3xl font-semibold">Nexora AI</h2><p className="mt-4 leading-relaxed text-stone-300">Publishing the same video twice means repeating the upload and caption checks. I built a single workspace to review the media and caption, schedule delivery and check each platform’s response.</p></div>
 <div className="space-y-4">{['Review one MP4 and caption','Queue delivery in the cloud','Check Facebook and Instagram separately'].map((s,i)=><div className="flex gap-4" key={s}><span className="font-mono text-amber-200">0{i+1}</span>{s}</div>)}<p className="text-sm leading-relaxed text-stone-300">In my 20-second enquiry demo, Instagram confirmed Reel publication. Facebook accepted the video for processing.</p><a className="inline-block text-amber-200 underline" href="https://www.instagram.com/uzmarahd/">Visit my Instagram ↗</a></div>
 </section>
 <h2 className="text-3xl font-semibold">Bring me one repetitive task.</h2><p className="my-4 max-w-xl text-stone-300">Tell me what starts it, which tools you use and who approves the result. I’ll suggest a small pilot and how we can test it.</p>
 <a className="mt-3 inline-block rounded-full bg-amber-200 px-6 py-3 font-bold text-black" href="/services#enquiry">Request a pilot →</a>
 </div></main>
}
