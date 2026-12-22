import { useQuery } from "@tanstack/react-query";
import { BarChart3, CircleCheck, CircleAlert, Zap } from "lucide-react";
import api from "../../services/api";
import PageHeader from "../../components/common/PageHeader";
import Card from "../../components/ui/Card";

export default function Analytics() {
  const { data = {}, isLoading } = useQuery({
    queryKey: ["analytics"],
    queryFn: async () => (await api.get("/analytics/overview")).data.data,
  });
  const cards = [
    { label: "Total posts", value: data.totalPosts || 0, icon: BarChart3 },
    {
      label: "Published attempts",
      value: data.publishedAttempts || 0,
      icon: CircleCheck,
    },
    {
      label: "Failed attempts",
      value: data.failedAttempts || 0,
      icon: CircleAlert,
    },
    { label: "Success rate", value: `${data.successRate || 0}%`, icon: Zap },
  ];
  return (
    <div>
      <PageHeader
        eyebrow="Performance"
        title="Analytics"
        description="Database-backed publishing performance for this workspace."
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <Card className="flex min-h-24 items-center gap-3 p-4" key={label}>
            <div className="grid size-10 place-items-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300">
              <Icon size={19} />
            </div>
            <div>
              <p className="text-xs text-[var(--app-muted)]">{label}</p>
              <strong className="mt-1 block text-2xl">
                {isLoading ? "—" : value}
              </strong>
            </div>
          </Card>
        ))}
      </div>
      <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="min-h-56 p-5">
          <h2 className="text-sm font-bold">Publishing activity</h2>
          <p className="mt-2 text-xs text-[var(--app-muted)]">
            {data.publishedAttempts || 0} published ? {data.failedAttempts || 0}{" "}
            failed
          </p>
        </Card>
        <Card className="min-h-56 p-5">
          <h2 className="text-sm font-bold">Social engagement</h2>
          <p className="mt-2 text-xs text-[var(--app-muted)]">
            Platform engagement metrics require an approved social media
            integration.
          </p>
        </Card>
      </section>
    </div>
  );
}
