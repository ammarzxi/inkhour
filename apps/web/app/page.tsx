"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Bookmark, ChevronDown, ExternalLink, Filter, Layers3, LoaderCircle, Search, Sparkles, TrendingUp, Radio, RefreshCw } from "lucide-react";

type Evidence = { source: string; title: string; url: string; excerpt: string; points: number; comments: number; publishedAt: string };
type Problem = { id: number; title: string; summary: string; category: string; evidence_count: number; discussion_points: number; discussion_comments: number; opportunity_score: number; last_seen_at: string; status: string; evidence: Evidence[] };

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";
const demoProblems: Problem[] = [
  { id: 1, title: "Teams lose track of client approvals across chat threads", summary: "People describe chasing feedback across email and chat, with no clear record of what has been approved.", category: "Agency operations", evidence_count: 8, discussion_points: 126, discussion_comments: 42, opportunity_score: 91, last_seen_at: new Date().toISOString(), status: "unreviewed", evidence: [{ source: "demo", title: "Example discussion about client approvals", url: "https://news.ycombinator.com/", excerpt: "Illustrative sample evidence. Connect the API and collect live discussions.", points: 24, comments: 12, publishedAt: new Date().toISOString() }] },
  { id: 2, title: "Freelancers spend time following up on unpaid invoices", summary: "Independent workers discuss manual reminders, payment status tracking and uncertainty around overdue invoices.", category: "Freelancing", evidence_count: 6, discussion_points: 88, discussion_comments: 31, opportunity_score: 84, last_seen_at: new Date().toISOString(), status: "unreviewed", evidence: [] },
  { id: 3, title: "Developers need a clearer view of failed webhook deliveries", summary: "Integration failures are difficult to trace when delivery history, retries and payload inspection live in different places.", category: "Developer tools", evidence_count: 5, discussion_points: 104, discussion_comments: 27, opportunity_score: 79, last_seen_at: new Date().toISOString(), status: "unreviewed", evidence: [] },
  { id: 4, title: "Small teams maintain operational workflows in spreadsheets", summary: "People rely on shared sheets for handoffs and status tracking, then struggle with stale or conflicting information.", category: "Small business", evidence_count: 4, discussion_points: 63, discussion_comments: 19, opportunity_score: 68, last_seen_at: new Date().toISOString(), status: "unreviewed", evidence: [] },
  { id: 5, title: "Remote teams repeat the same status meetings", summary: "Teams want async updates but have trouble collecting concise, reliable progress reports.", category: "Team operations", evidence_count: 3, discussion_points: 42, discussion_comments: 16, opportunity_score: 61, last_seen_at: new Date().toISOString(), status: "unreviewed", evidence: [] }
];
const categories = ["All", "Agency operations", "Freelancing", "Developer tools", "Small business", "Team operations", "Personal productivity", "Other"];
const scoreLabel = (score: number) => score >= 75 ? "Strong signal" : score >= 50 ? "Worth a look" : "Early signal";

export default function Home() {
  const [problems, setProblems] = useState<Problem[]>(demoProblems);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("score");
  const [selected, setSelected] = useState<Problem | null>(demoProblems[0]);
  const [collecting, setCollecting] = useState(false);
  const [connected, setConnected] = useState(false);
  const [notice, setNotice] = useState("Showing illustrative sample data. Connect PostgreSQL to collect live discussions.");
  const [saved, setSaved] = useState<number[]>([]);

  async function loadProblems() {
    try {
      const healthUrl = API.replace("/api", "") + "/api/health";
      const results = await Promise.all([
        fetch(healthUrl),
        fetch(API + "/problems?q=" + encodeURIComponent(query) + "&category=" + encodeURIComponent(category) + "&sort=" + sort)
      ]);
      if (!results[1].ok) throw new Error("API unavailable");
      const data = await results[1].json();
      setProblems(data.problems);
      setConnected(results[0].ok);
      setNotice(results[0].ok ? "Connected to your ProblemFetcher database." : "API responded, but the database health check needs attention.");
      setSelected(current => data.problems.find((p: Problem) => p.id === current?.id) ?? data.problems[0] ?? null);
    } catch {
      setConnected(false);
      setProblems(demoProblems.filter(p => (category === "All" || p.category === category) && (p.title + p.summary).toLowerCase().includes(query.toLowerCase())).sort((a,b) => sort === "recent" ? 0 : sort === "evidence" ? b.evidence_count-a.evidence_count : b.opportunity_score-a.opportunity_score));
      setNotice("Showing illustrative sample data. Start the API and connect PostgreSQL for live collection.");
    }
  }

  useEffect(() => { loadProblems(); }, [query, category, sort]);

  async function collect() {
    setCollecting(true);
    try {
      const response = await fetch(API + "/problems/collect", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Collection failed");
      setNotice("Collected " + data.collected + " discussions from " + data.source + "; processed " + data.processed + ".");
      await loadProblems();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Collection failed. Check your API and database.");
    } finally { setCollecting(false); }
  }

  const stats = useMemo(() => ({
    total: problems.length,
    recurring: problems.filter(p => p.evidence_count > 1).length,
    mentions: problems.reduce((sum,p) => sum + p.evidence_count, 0),
    high: problems.filter(p => p.opportunity_score >= 75).length
  }), [problems]);

  const statItems = [
    { label: "Problems found", value: stats.total, icon: Layers3 },
    { label: "Supporting mentions", value: stats.mentions, icon: Radio },
    { label: "Recurring patterns", value: stats.recurring, icon: RefreshCw },
    { label: "Strong signals", value: stats.high, icon: TrendingUp }
  ];

  return (
    <main className="min-h-screen">
      <header className="border-b border-white/[.07]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-4 lg:px-10">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[.06]"><Layers3 size={18} /></div>
            <div><div className="text-sm font-semibold tracking-tight">problemfetcher</div><div className="text-[10px] uppercase tracking-[.18em] text-[#777e89]">Opportunity research</div></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-white/[.08] px-3 py-1.5 text-xs text-[#a2a8b2] sm:flex"><span className={"h-1.5 w-1.5 rounded-full " + (connected ? "bg-[#b8df8b]" : "bg-[#d6a66c]")} />{connected ? "Database connected" : "Demo mode"}</div>
            <button onClick={collect} disabled={collecting} className="flex items-center gap-2 rounded-lg bg-[#c8e6a0] px-3.5 py-2.5 text-xs font-semibold text-[#182014] transition hover:bg-[#d8efb6] disabled:opacity-60">
              {collecting ? <LoaderCircle size={14} className="animate-spin" /> : <RefreshCw size={14} />} Collect discussions
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-6 pb-16 pt-10 lg:px-10">
        <div className="mb-9 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[.2em] text-[#a8c88a]"><Sparkles size={13} /> Find the friction</div>
            <h1 className="max-w-2xl font-[family-name:var(--font-newsreader)] text-4xl leading-[1.04] tracking-tight text-[#f0f0ec] sm:text-5xl">Find problems worth <span className="italic text-[#c8e6a0]">solving.</span></h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#8f96a1]">Recurring frustrations from public discussions, organized into research leads for your next product.</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#858c97]"><Radio size={14} /> First source: Hacker News</div>
        </div>

        <div className="mb-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {statItems.map(item => <div key={item.label} className="rounded-xl border border-white/[.075] bg-[#101216] p-4">
            <div className="mb-3 flex items-center justify-between text-xs text-[#8e95a0]"><span>{item.label}</span><item.icon size={15}/></div>
            <div className="text-2xl font-semibold tracking-tight tabular-nums">{item.value}</div>
          </div>)}
        </div>

        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-white/[.075] bg-[#101216] p-3 sm:flex-row">
          <div className="flex flex-1 items-center gap-2 px-2"><Search size={16} className="shrink-0 text-[#747c87]"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search problems, workflows, industries..." className="w-full bg-transparent py-1.5 text-sm outline-none placeholder:text-[#646b76]"/></div>
          <div className="flex flex-wrap gap-2">
            <div className="relative"><Filter size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#858c97]"/><select value={category} onChange={e=>setCategory(e.target.value)} className="appearance-none rounded-lg border border-white/[.08] bg-[#171a20] py-2 pl-8 pr-8 text-xs text-[#c4c8cf] outline-none">{categories.map(c=><option key={c}>{c}</option>)}</select><ChevronDown size={12} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#858c97]"/></div>
            <div className="relative"><select value={sort} onChange={e=>setSort(e.target.value)} className="appearance-none rounded-lg border border-white/[.08] bg-[#171a20] py-2 pl-3 pr-8 text-xs text-[#c4c8cf] outline-none"><option value="score">Opportunity score</option><option value="evidence">Most evidence</option><option value="recent">Recently seen</option></select><ChevronDown size={12} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#858c97]"/></div>
          </div>
        </div>

        <div className="mb-4 flex items-center justify-between"><div className="text-xs text-[#7f8792]">DISCOVERED PROBLEMS <span className="ml-1 text-[#c4c8cf]">{problems.length}</span></div><div className="text-[11px] text-[#737b86]">Sorted by {sort === "score" ? "opportunity score" : sort === "evidence" ? "supporting evidence" : "recent activity"}</div></div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_390px]">
          <section className="space-y-2">
            {problems.map(problem => <button key={problem.id} onClick={()=>setSelected(problem)} className={"w-full rounded-xl border p-4 text-left transition " + (selected?.id === problem.id ? "border-[#b8d994]/40 bg-[#141a13]" : "border-white/[.07] bg-[#101216] hover:border-white/[.15] hover:bg-[#13161b]")}>
              <div className="mb-3 flex items-center justify-between gap-3"><span className="rounded-md border border-white/[.08] px-2 py-1 text-[10px] text-[#a4abb5]">{problem.category}</span><span className="flex items-center gap-1.5 text-[10px] text-[#a9c88b]"><span className="h-1.5 w-1.5 rounded-full bg-[#a9c88b]"/>{scoreLabel(problem.opportunity_score)}</span></div>
              <div className="mb-2 text-[15px] font-medium leading-6 text-[#e8e9e6]">{problem.title}</div>
              <p className="line-clamp-2 text-xs leading-5 text-[#858d98]">{problem.summary}</p>
              <div className="mt-4 flex items-center gap-4 border-t border-white/[.06] pt-3 text-[10px] text-[#78808b]"><span>{problem.evidence_count} mentions</span><span>{problem.discussion_points} points</span><span>{problem.discussion_comments} comments</span><span className="ml-auto flex items-center gap-1">View details <ArrowUpRight size={12}/></span></div>
            </button>)}
            {problems.length === 0 && <div className="rounded-xl border border-dashed border-white/10 px-6 py-14 text-center"><Search size={20} className="mx-auto mb-3 text-[#737b86]"/><div className="text-sm text-[#c4c8cf]">No matching problems</div><p className="mt-1 text-xs text-[#777f8a]">Try a different search or collect more discussions.</p></div>}
          </section>

          <aside className="h-fit rounded-xl border border-white/[.08] bg-[#101216] xl:sticky xl:top-5">
            {selected ? <>
              <div className="flex items-center justify-between border-b border-white/[.07] px-5 py-4"><div className="text-[10px] font-medium uppercase tracking-[.17em] text-[#89919c]">Problem brief</div><button onClick={()=>setSaved(old=>old.includes(selected.id)?old.filter(id=>id!==selected.id):[...old,selected.id])} className={"rounded-lg border p-2 " + (saved.includes(selected.id)?"border-[#c8e6a0]/30 text-[#c8e6a0]":"border-white/[.08] text-[#8c939e]")} aria-label="Save problem"><Bookmark size={15} fill={saved.includes(selected.id)?"currentColor":"none"}/></button></div>
              <div className="p-5">
                <span className="rounded-md bg-white/[.06] px-2 py-1 text-[10px] text-[#aab1bb]">{selected.category}</span>
                <h2 className="mt-4 font-[family-name:var(--font-newsreader)] text-2xl leading-tight">{selected.title}</h2>
                <p className="mt-3 text-xs leading-6 text-[#969da7]">{selected.summary}</p>
                <div className="my-5 rounded-lg border border-white/[.07] bg-[#15191e] p-4">
                  <div className="flex items-center justify-between"><span className="text-[10px] uppercase tracking-[.15em] text-[#8a929d]">Opportunity signal</span><span className="text-xl font-semibold tabular-nums text-[#c8e6a0]">{selected.opportunity_score}<span className="text-xs text-[#7f8791]">/100</span></span></div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[.08]"><div className="h-full rounded-full bg-[#b8d994]" style={{width:selected.opportunity_score + "%"}}/></div>
                  <p className="mt-3 text-[10px] leading-4 text-[#78818c]">A prioritization heuristic based on discussion activity, recency and repeated evidence. Not a measure of willingness to pay.</p>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-white/[.04] p-2"><div className="text-lg font-semibold">{selected.evidence_count}</div><div className="text-[9px] text-[#7e8792]">Mentions</div></div>
                  <div className="rounded-lg bg-white/[.04] p-2"><div className="text-lg font-semibold">{selected.discussion_points}</div><div className="text-[9px] text-[#7e8792]">Points</div></div>
                  <div className="rounded-lg bg-white/[.04] p-2"><div className="text-lg font-semibold">{selected.discussion_comments}</div><div className="text-[9px] text-[#7e8792]">Comments</div></div>
                </div>
                <div className="mb-3 mt-6 flex items-center justify-between"><div className="text-[10px] font-medium uppercase tracking-[.15em] text-[#89919c]">Source evidence</div><span className="text-[10px] text-[#737b86]">{selected.evidence?.length || 0} sources</span></div>
                <div className="space-y-2">
                  {(selected.evidence || []).map((item,index)=><a key={index} href={item.url} target="_blank" rel="noreferrer" className="block rounded-lg border border-white/[.07] p-3 transition hover:border-white/20"><div className="mb-1 flex items-center justify-between text-[10px] text-[#8b939e]"><span>{item.source}</span><ExternalLink size={11}/></div><div className="text-xs leading-5 text-[#d2d5d8]">{item.title}</div>{item.excerpt && <p className="mt-2 line-clamp-3 text-[10px] leading-4 text-[#7e8791]">{item.excerpt}</p>}</a>)}
                  {!selected.evidence?.length && <div className="rounded-lg border border-dashed border-white/10 p-3 text-[10px] leading-5 text-[#7f8792]">No source evidence is attached to this sample. Live records include links to the original discussion.</div>}
                </div>
                <div className="mt-5 flex items-center gap-2 text-[10px] text-[#747d88]"><ArrowDownRight size={13}/> Next step: interview people who experience this problem.</div>
              </div>
            </> : <div className="p-8 text-center text-xs text-[#858d98]">Select a problem to inspect its evidence.</div>}
          </aside>
        </div>

        <div className="mt-6 flex items-start gap-2 rounded-lg border border-white/[.06] bg-white/[.02] px-4 py-3 text-[10px] leading-5 text-[#777f8a]"><Sparkles size={13} className="mt-0.5 shrink-0 text-[#a8c88a]"/><span>{notice} Automated extraction can surface leads, but it cannot establish that customers will pay. Verify each opportunity with interviews and existing purchasing behaviour.</span></div>
        <footer className="mt-10 flex flex-col justify-between gap-2 border-t border-white/[.07] pt-5 text-[10px] text-[#626a75] sm:flex-row"><span>PROBLEMFETCHER · EARLY BUILD</span><span>Collect signals. Verify the problem. Then build.</span></footer>
      </div>
    </main>
  );
}
