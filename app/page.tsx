import { getHomePageData } from "@/lib/actions";
import HackerHomeClient from "./HackerHomeClient";

export const dynamic = "force-dynamic";

export default async function HackerHomePage() {
  const initialData = await getHomePageData();
  return <HackerHomeClient initialData={initialData} />;
}
