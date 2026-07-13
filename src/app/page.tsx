import { getMetrics } from "@/data/pubdev";
import { toCumulative } from "@/domain/compute";
import { Hero } from "@/components/home/Hero";
import { LiveProofStrip } from "@/components/home/LiveProofStrip";
import { HowItWorks } from "@/components/home/HowItWorks";

export default async function Home() {
  const dioResult = await getMetrics("dio");
  const dioWeekly = dioResult.ok ? dioResult.data.scorecard?.weeklyVersionDownloads : null;
  const dioCumulative = dioWeekly ? toCumulative(dioWeekly.totalWeeklyDownloads, dioWeekly.newestDate) : [];
  const dioThirtyDay = dioResult.ok ? dioResult.data.score.downloadCount30Days : null;

  return (
    <div>
      <Hero />
      <LiveProofStrip cumulativePoints={dioCumulative} thirtyDayDownloads={dioThirtyDay} />
      <HowItWorks />
    </div>
  );
}
