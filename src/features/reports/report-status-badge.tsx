import { Badge } from "@/components/panelui/badge";
import { Text } from "@/components/panelui/text";
import { useUniwind } from "uniwind";
import {
  consumerTicketStatusColors,
  consumerTicketStatusLabel,
} from "./status";
export function ReportStatusBadge({ status }: { status: unknown }) {
  const { theme } = useUniwind();
  const colors = consumerTicketStatusColors(
    status,
    theme === "dark" || theme.endsWith("-dark"),
  );
  return (
    <Badge
      variant="secondary"
      className="rounded-full px-2.5 py-0.5"
      style={{ backgroundColor: colors.background }}
    >
      <Text
        size="xs"
        weight="medium"
        className="leading-4"
        style={{ color: colors.foreground }}
      >
        {consumerTicketStatusLabel(status)}
      </Text>
    </Badge>
  );
}
