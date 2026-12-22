import { useQuery } from "@tanstack/react-query";
import api from "../../services/api";
import PageHeader from "../../components/common/PageHeader";
import EmptyState from "../../components/common/EmptyState";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";

export default function PublishingHistory() {
  const { data = [] } = useQuery({
    refetchInterval: 30000,
    queryKey: ["publishingActivity"],
    queryFn: async () => (await api.get("/dashboard/activity")).data.data,
  });
  return (
    <div>
      <PageHeader
        eyebrow="Publishing"
        title="Publishing history"
        description="Review publishing attempts and their results."
      />
      <Card>
        {data.length ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="text-left text-[10px] uppercase text-[var(--app-muted)]">
                  <th className="h-11 px-4">Post</th>
                  <th className="px-4">Platform</th>
                  <th className="px-4">Status</th>
                  <th className="px-4">Attempted</th>
                  <th className="px-4">Error</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item) => (
                  <tr
                    className="border-t border-[var(--app-border)] text-xs"
                    key={item._id}
                  >
                    <td className="h-14 px-4">
                      {item.postId?.title || "Post"}
                    </td>
                    <td className="px-4 capitalize">{item.platform}</td>
                    <td className="px-4">
                      <Badge
                        variant={
                          item.status === "published"
                            ? "success"
                            : item.status === "failed"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {item.status}
                      </Badge>
                    </td>
                    <td className="px-4">
                      {new Date(item.attemptedAt).toLocaleString()}
                    </td>
                    <td className="px-4 text-[var(--app-muted)]">
                      {item.errorMessage || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No publishing history"
            description="Posts published or attempted by connected integrations will appear here."
          />
        )}
      </Card>
    </div>
  );
}
