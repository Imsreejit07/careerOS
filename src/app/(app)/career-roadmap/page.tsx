import { getRoadmapData } from "@/actions/roadmap";
import { RoadmapClient } from "@/components/roadmap/RoadmapClient";

export default async function CareerRoadmapPage() {
  const data = await getRoadmapData();
  return <RoadmapClient initialData={data} />;
}
