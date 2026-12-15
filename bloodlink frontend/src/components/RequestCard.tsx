import { Link } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { formatDateTime, fromApiBloodGroup } from "@/api/mappers";
import type { ApiBloodRequest, ApiResponseStatus } from "@/api/types";
import { Badge, type BadgeTone } from "@/components/Badge";
import { BloodTile } from "@/components/BloodTile";
import { ProgressBar } from "@/components/ProgressBar";

const RESPONSE_BADGE: Record<
  ApiResponseStatus,
  { label: string; tone: BadgeTone }
> = {
  PENDING: { label: "Pending", tone: "warn" },
  ACCEPTED: { label: "Accepted", tone: "success" },
  REJECTED: { label: "Declined", tone: "neutral" },
  DONATION_CONFIRMED: { label: "Confirmed", tone: "success" },
};

export function RequestCard({
  request,
  responseStatus,
}: {
  request: ApiBloodRequest;
  responseStatus?: ApiResponseStatus;
}) {
  const unitLabel = request.unitsNeeded === 1 ? "unit" : "units";
  const fulfilled = request.status === "FULFILLED";
  const closed = request.status === "CLOSED" || request.status === "EXPIRED";

  return (
    <Link
      href={{ pathname: "/(tabs)/requests/[id]", params: { id: request.id } }}
      asChild
    >
      <Pressable className="gap-3 rounded-2xl border border-line bg-white p-4 active:opacity-80">
        <View className="flex-row items-center gap-3">
          <BloodTile group={fromApiBloodGroup(request.bloodGroup)} />
          <View className="flex-1">
            <Text className="text-base font-extrabold text-ink">
              {request.hospital}
            </Text>
            <Text className="text-sm text-muted">
              {request.city} · {request.unitsNeeded} {unitLabel} ·{" "}
              {formatDateTime(request.requiredAt)}
            </Text>
          </View>
          {responseStatus && responseStatus !== "PENDING" ? (
            <Badge
              label={RESPONSE_BADGE[responseStatus].label}
              tone={RESPONSE_BADGE[responseStatus].tone}
            />
          ) : fulfilled ? (
            <Badge label="Fulfilled" tone="success" />
          ) : closed ? (
            <Badge label={request.status === "CLOSED" ? "Closed" : "Expired"} tone="neutral" />
          ) : request.urgency === "URGENT" ? (
            <Badge label="Urgent" tone="urgent" />
          ) : (
            <Badge label="Normal" tone="neutral" />
          )}
        </View>

        <ProgressBar value={request.confirmedUnits} max={request.unitsNeeded} />

        {fulfilled || closed ? null : (
          <View className="flex-row justify-between">
            <Text className="text-sm text-muted">
              {request.confirmedUnits} of {request.unitsNeeded} units confirmed
            </Text>
            <Text className="text-sm text-muted">
              {request.remainingUnits} remaining
            </Text>
          </View>
        )}
      </Pressable>
    </Link>
  );
}
