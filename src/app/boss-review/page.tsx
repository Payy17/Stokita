import { BossReviewClient } from "@/components/BossReviewClient";

export const dynamic = "force-dynamic";

export default async function BossReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  return <BossReviewClient token={params.token || ""} />;
}
