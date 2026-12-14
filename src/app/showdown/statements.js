export const problemStatements = {
  Fintech: [
    {
      theme: "Flash-Sale Lending & Responsible BNPL Underwriting",
      title: "Real-Time Cash-Flow Underwriting & Impulse-Safe Credit for Live Mega-Sales",
      intro: "Flash sales and festive drops push Gen Z, gig workers, and new-to-credit shoppers to make credit decisions in seconds, while countdowns and FOMO can encourage borrowers to take on more than they can repay.",
      description:
        "## Context & Background\nDuring high-energy flash sales and festive drops, millions of retail consumers—especially Gen Z, gig workers, and new-to-credit shoppers—rush to check out within seconds using instant credit lines and Buy Now, Pay Later (BNPL) options. Driven by countdown timers and intense Fear Of Missing Out (FOMO), credit applications surge exponentially the moment a sale goes live.\n\n## The Core Problem\nUnder extreme checkout time pressure and concurrency spikes, both borrowers and lenders suffer from broken real-time decisioning:\n\n- **Lender Underwriting Bottlenecks:** Traditional bureau-based credit engines either lag under millions of concurrent requests—causing legitimate buyers to lose flash-sale inventory—or rely on blunt fallback rules that reject credit-worthy thin-file users.\n- **Borrower “Phantom Debt Stacking”:** Frictionless 1-click BNPL checkouts remove the psychological pain of spending, causing shoppers to impulsively stack multiple micro-EMIs across different carts without realizing how combined auto-debits will crush their cash flow over the next 3 months.",
    },
    {
      theme: "Real-Time Recurring-Mandate & Subscription-Trap Firewall",
      title: "Authorization-Time UPI AutoPay & Virtual-Card Guard Against Silent Renewals and Price Hikes",
      intro: "Consumers accumulate recurring mandates and subscriptions that can quietly renew at higher prices, while blanket autopay blocks risk disrupting essential bills.",
      description:
        "## Context & Background\nModern consumers accumulate dozens of recurring UPI AutoPay mandates and card-on-file subscriptions across OTT apps, SaaS free trials, cloud tools, and gym memberships. Merchants routinely exploit “set-and-forget” billing through silent post-trial price jumps (₹99 to ₹1,999), buried cancellation flows, and aggressive retry loops that ping a user's account at 3 AM right after salary credit until a charge slips through.\n\n## The Core Problem\nStatic bank alerts only notify users after money has already left their account, while blunt “block all autopay” toggles break essential recurring bills:\n\n- **Silent Billing Drain & Retry Exploits:** Without inspecting incoming mandate authorization requests in real time against original trial terms, historical billing amounts, and merchant retry patterns, users lose thousands annually to zombie subscriptions and unannounced price hikes before they can dispute them.\n- **False-Positive Blocking on Critical Bills:** Over-aggressive auto-blocking accidentally rejects legitimate variable bills—such as electricity, broadband, SIPs, or loan EMIs—triggering service cutoffs, late fees, and credit-score penalties.",
    },
    {
      theme: "Seasonal Cash-Flow Financial Structuring & Micro-Enterprise Advisory",
      title: "AI-Driven Financial Structuring & Demography-Aware Banking/Insurance Matching for Rural Micro-Entrepreneurs",
      intro: "Rural micro-entrepreneurs, artisans, and farmers need financial products and repayment schedules that reflect sharp seasonal income changes.",
      description:
        "## Context & Background\nRural micro-entrepreneurs, artisans, and farmers experience sharp seasonal income swings tied to harvest, festival, and local economic cycles—meaning their need for working-capital loans, crop/micro-insurance, and savings products shifts dramatically throughout the year. Yet financial institutions pitch generic year-round products with rigid monthly EMIs that mismatch seasonal cash flows.\n\n## The Core Problem\nConventional banking CRMs and static credit calculators ignore demographic, regional, and seasonal cash-flow cycles:\n\n- **Mismatched Timing & Credit Exclusion:** Offering credit or insurance after a sowing or peak-inventory window has already passed forces micro-entrepreneurs into high-interest informal moneylenders, while rigid repayment schedules trigger avoidable defaults during lean months.\n- **Fragmented Structuring:** Rural business owners struggle to combine subsidies, formal micro-credit, and insurance into a sustainable capital structure without automated financial structuring tailored to their local economic cycle.",
    },
  ],
  Logistics: [
    {
      theme: "Hyperlocal Dark-Store Surge Orchestration & Rider Dispatch",
      title: "Dynamic Order-Batching & Micro-Fulfillment Routing Under 10-Minute Delivery Spikes",
      intro: "Quick-commerce dark stores face sharp local demand spikes just as traffic worsens and rider availability drops, putting tight delivery promises under pressure.",
      description:
        "## Context & Background\nQuick-commerce platforms promising 10-to-15-minute deliveries face sudden, hyper-localized demand shocks—such as unexpected monsoon downpours, festival-eve rushes, or live match-break surges—where order inflows at a single dark store jump 15x–25x within minutes. At the exact same moment, road congestion spikes and active rider availability drops sharply, turning routine last-mile dispatch into a high-concurrency optimization problem under strict SLA timers.\n\n## The Core Problem\nStatic zone-based dispatch and greedy nearest-rider assignment break down when order density, picker backlog, and real-time traffic shift simultaneously:\n\n- **SLA Collapse & Cascade Delays:** Over-batching orders onto stretched riders—or dispatching riders before dark-store picking is synchronized—triggers cascading delivery misses, melted or spoiled perishables, and high cancellation rates.\n- **Fleet Starvation & Deadhead Waste:** Conservative 1-to-1 assignments and rigid dark-store boundary locks leave riders idling in adjacent low-demand zones while neighboring stores choke on backlogged carts and localized stockouts.",
    },
    {
      theme: "Multi-Echelon Inventory Allocation During Festive Mega-Sales",
      title: "Real-Time Inventory Rebalancing & Split-Shipment Prevention Across Distributed Fulfillment Networks",
      intro: "Festive mega-sales create fast-moving regional demand shifts that challenge inventory visibility and fulfillment across warehouse networks.",
      description:
        "## Context & Background\nDuring nationwide festive mega-sales, e-commerce logistics networks manage millions of SKUs across tiered mother warehouses, regional hubs, and city-level fulfillment centers. Viral product drops and regional flash deals trigger sudden demand shifts that diverge sharply from pre-sale forecasts within hours, stressing both inventory consistency and fulfillment routing.\n\n## The Core Problem\nTraditional batch-nightly ERP syncs and static regional safety-stock rules cannot keep pace with real-time demand drift across multi-hop warehouse networks:\n\n- **Split-Shipment Explosions & Margin Bleed:** When local hubs stock out of fast-moving SKUs, fulfillment engines silently split single customer carts across 3–4 distant warehouses via air freight, multiplying packaging waste, shipping costs, and delivery times.\n- **Stranded Stock & Concurrency Overselling:** Locking inventory rigidly to regional quotas traps unsold stock in low-demand zones while high-demand regions go out of stock—and under high-concurrency checkouts, weak inventory locking causes race conditions that oversell the last remaining units.",
    },
    {
      theme: "Tamper-Proof Agricultural Supply-Chain Transparency & Price Traceability",
      title: "Blockchain-Backed Farm-to-Retail Traceability, Quality Verification & Margin-Leakage Auditing",
      intro: "Agricultural supply chains pass through multiple intermediaries, leaving buyers unable to verify produce and farmers with little visibility into final prices.",
      description:
        "## Context & Background\nBetween rural farms and urban retail shelves, agricultural produce changes hands across 4 to 6 intermediaries—aggregators, commission agents, cold-storage operators, transporters, and wholesalers. Because batch records, grade certificates, and handoff prices are kept on disconnected paper slips, buyers cannot verify origin or quality while farmers receive a tiny fraction of the final retail price.\n\n## The Core Problem\nCentralized ERP logs and paper-based mandi receipts fail to enforce end-to-end accountability across fragmented, low-trust agricultural supply chains:\n\n- **Opaque Pricing & Batch Adulteration:** Intermediaries can mix low-grade produce into certified batches, misreport transit weight loss, or inflate handling margins with zero auditable trail connecting farm-gate harvest lots to retail shelves.\n- **Adoption Friction vs. Verification Rigor:** Heavyweight enterprise blockchain workflows fail when rural farmers and truckers lack reliable connectivity or technical literacy, leading to broken chain-of-custody records mid-transit.",
    },
  ],
};
