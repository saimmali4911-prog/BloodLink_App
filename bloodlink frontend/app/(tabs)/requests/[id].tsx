import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError } from "@/api/client";
import { donationApi, donorApi, requestApi } from "@/api/endpoints";
import {
  formatDateTime,
  formatRelativeTime,
  fromApiBloodGroup,
} from "@/api/mappers";
import type {
  ApiBloodRequest,
  ApiDonorResponseItem,
  ApiMatchedRequestItem,
  ApiResponseStatus,
} from "@/api/types";
import { Badge, type BadgeTone } from "@/components/Badge";
import { Avatar } from "@/components/BloodTile";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ProgressBar } from "@/components/ProgressBar";
import { ScreenHeader } from "@/components/ScreenHeader";
import { TextField } from "@/components/TextField";
import { useAuth } from "@/features/auth/AuthContext";

const STATUS_BADGE: Record<
  ApiResponseStatus,
  { label: string; tone: BadgeTone }
> = {
  PENDING: { label: "Pending", tone: "warn" },
  ACCEPTED: { label: "Accepted", tone: "warn" },
  DONATION_CONFIRMED: { label: "Donation confirmed", tone: "success" },
  REJECTED: { label: "Declined", tone: "neutral" },
};

export default function RequestDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const isDonor = user?.role === "DONOR";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Recipient state
  const [request, setRequest] = useState<ApiBloodRequest | null>(null);
  const [responses, setResponses] = useState<ApiDonorResponseItem[]>([]);
  const [confirmedDonationIds, setConfirmedDonationIds] = useState<
    Record<string, string>
  >({});
  const [reviewingDonationId, setReviewingDonationId] = useState<string | null>(
    null,
  );
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewedDonations, setReviewedDonations] = useState<
    Record<string, boolean>
  >({});

  // Donor state
  const [matchedItem, setMatchedItem] = useState<ApiMatchedRequestItem | null>(
    null,
  );

  const load = useCallback(async () => {
    if (!id || !user) return;
    setError(null);
    try {
      if (isDonor) {
        const res = await donorApi.getMatchedRequests(1, 50);
        const found = res.requests.find((item) => item.request.id === id) ?? null;
        setMatchedItem(found);
      } else {
        const [reqRes, respRes] = await Promise.all([
          requestApi.getById(id),
          requestApi.getResponses(id),
        ]);
        setRequest(reqRes.request);
        setResponses(respRes.responses);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load request.");
    } finally {
      setLoading(false);
    }
  }, [id, user, isDonor]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function handleConfirmDonation(responseId: string) {
    if (!id) return;
    setError(null);
    setBusyId(responseId);
    try {
      const res = await requestApi.confirmDonation(id, responseId);
      setConfirmedDonationIds((prev) => ({
        ...prev,
        [responseId]: res.donation.id,
      }));
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not confirm donation.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleSubmitReview() {
    if (!reviewingDonationId) return;
    setBusyId(reviewingDonationId);
    try {
      await donationApi.createReview(reviewingDonationId, {
        rating,
        comment: reviewComment.trim() ? reviewComment.trim() : null,
      });
      setReviewedDonations((prev) => ({
        ...prev,
        [reviewingDonationId]: true,
      }));
      setReviewingDonationId(null);
      setReviewComment("");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not submit review.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleFulfil() {
    if (!id) return;
    setBusyId("fulfil");
    try {
      await requestApi.fulfil(id);
      router.back();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not fulfil request.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleClose() {
    if (!id) return;
    setBusyId("close");
    try {
      await requestApi.close(id);
      router.back();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not close request.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDonorDecision(action: "accept" | "decline") {
    if (!id) return;
    setError(null);
    setBusyId(action);
    try {
      if (action === "accept") {
        await donorApi.acceptRequest(id);
      } else {
        await donorApi.declineRequest(id);
      }
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not submit your response.",
      );
    } finally {
      setBusyId(null);
    }
  }

  function openWhatsApp(phone: string) {
    const clean = phone.replace(/[^\d]/g, "");
    const formatted = clean.startsWith("0") ? `92${clean.slice(1)}` : clean;
    void Linking.openURL(`https://wa.me/${formatted}`);
  }

  if (loading) {
    return (
      <SafeAreaView edges={["top"]} className="flex-1 bg-surface px-5 pt-4">
        <ScreenHeader title={isDonor ? "Blood request" : "My request"} />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#B3202E" />
        </View>
      </SafeAreaView>
    );
  }

  if (isDonor) {
    if (!matchedItem) {
      return (
        <SafeAreaView edges={["top"]} className="flex-1 bg-surface px-5 pt-4">
          <ScreenHeader title="Blood request" />
          <Text className="mt-8 text-center text-muted">
            {error ?? "Request not found."}
          </Text>
        </SafeAreaView>
      );
    }

    const r = matchedItem.request;
    const isPending = matchedItem.responseStatus === "PENDING";

    return (
      <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
        <ScrollView
          contentContainerClassName="gap-4 px-5 pb-8 pt-4"
          showsVerticalScrollIndicator={false}
        >
          <ScreenHeader title="Blood request" />

          {error ? (
            <View className="rounded-xl border border-danger/30 bg-soft px-4 py-3">
              <Text className="text-sm font-bold text-danger">{error}</Text>
            </View>
          ) : null}

          <View className="gap-3 rounded-3xl bg-primary p-5">
            <View className="flex-row items-center justify-between">
              {r.urgency === "URGENT" ? (
                <View className="rounded-full bg-white px-3 py-1">
                  <Text className="text-xs font-extrabold text-primary">
                    URGENT
                  </Text>
                </View>
              ) : (
                <View className="rounded-full border border-white/60 px-3 py-1">
                  <Text className="text-xs font-bold text-white">NORMAL</Text>
                </View>
              )}
              <Text className="text-xs text-white/90">
                Posted {formatRelativeTime(r.createdAt)}
              </Text>
            </View>

            <View className="flex-row items-center gap-4">
              <Text className="text-5xl font-extrabold text-white">
                {fromApiBloodGroup(r.bloodGroup)}
              </Text>
              <View>
                <Text className="text-sm text-white/90">needed</Text>
                <Text className="text-lg font-extrabold text-white">
                  {r.unitsNeeded} {r.unitsNeeded === 1 ? "unit" : "units"}
                </Text>
              </View>
            </View>
          </View>

          <View className="gap-4 rounded-2xl border border-line bg-white p-4">
            <View className="flex-row items-start gap-3">
              <Ionicons name="location-outline" size={20} color="#B3202E" />
              <View className="flex-1">
                <Text className="text-base font-extrabold text-ink">
                  {r.hospital}
                </Text>
                <Text className="text-sm text-muted">{r.city}</Text>
              </View>
            </View>

            <View className="border-t border-line pt-3 flex-row items-start gap-3">
              <Ionicons name="time-outline" size={20} color="#B3202E" />
              <View className="flex-1">
                <Text className="text-base font-extrabold text-ink">
                  Needed by {formatDateTime(r.requiredAt)}
                </Text>
                <Text className="text-sm text-muted">
                  Required date and time
                </Text>
              </View>
            </View>

            {r.note ? (
              <View className="border-t border-line pt-3 flex-row items-start gap-3">
                <Ionicons name="chatbox-outline" size={20} color="#B3202E" />
                <View className="flex-1">
                  <Text className="text-base font-extrabold text-ink">
                    Note from recipient
                  </Text>
                  <Text className="mt-0.5 text-sm leading-5 text-muted">
                    {r.note}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>

          <View className="gap-2 rounded-2xl border border-line bg-white p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-extrabold text-ink">
                Fulfilment so far
              </Text>
              <Text className="text-sm text-muted">
                {r.confirmedUnits} of {r.unitsNeeded} units confirmed
              </Text>
            </View>
            <ProgressBar
              value={r.confirmedUnits}
              max={r.unitsNeeded}
              fillClassName="bg-success"
            />
          </View>

          <View className="flex-row items-start gap-2">
            <Ionicons
              name="information-circle-outline"
              size={16}
              color="#6B6260"
            />
            <Text className="flex-1 text-xs leading-4 text-muted">
              Your phone number is shared with the recipient only after you
              accept. Final eligibility is decided by the donation centre.
            </Text>
          </View>

          {isPending ? (
            <View className="mt-2 flex-row gap-3">
              <View className="flex-1">
                <PrimaryButton
                  title="Decline"
                  variant="outline"
                  loading={busyId === "decline"}
                  onPress={() => handleDonorDecision("decline")}
                />
              </View>
              <View className="flex-1">
                <PrimaryButton
                  title="Accept request"
                  loading={busyId === "accept"}
                  onPress={() => handleDonorDecision("accept")}
                />
              </View>
            </View>
          ) : (
            <View className="items-center rounded-2xl border border-line bg-white p-4">
              <Badge
                label={STATUS_BADGE[matchedItem.responseStatus].label}
                tone={STATUS_BADGE[matchedItem.responseStatus].tone}
              />
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!request) {
    return (
      <SafeAreaView edges={["top"]} className="flex-1 bg-surface px-5 pt-4">
        <ScreenHeader title="My request" />
        <Text className="mt-8 text-center text-muted">
          {error ?? "Request not found."}
        </Text>
      </SafeAreaView>
    );
  }

  const canFulfil =
    request.status === "OPEN" && request.confirmedUnits >= request.unitsNeeded;
  const fulfilled = request.status === "FULFILLED";
  const closed = request.status === "CLOSED" || request.status === "EXPIRED";
  const pendingCount = responses.filter((r) => r.status === "PENDING").length;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <ScrollView
        contentContainerClassName="gap-4 px-5 pb-8 pt-4"
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="My request" />

        {error ? (
          <View className="rounded-xl border border-danger/30 bg-soft px-4 py-3">
            <Text className="text-sm font-bold text-danger">{error}</Text>
          </View>
        ) : null}

        <View className="gap-3 rounded-3xl bg-primary p-4">
          <View className="flex-row items-center gap-3">
            <Text className="text-3xl font-extrabold text-white">
              {fromApiBloodGroup(request.bloodGroup)}
            </Text>
            <View className="flex-1">
              <Text className="text-base font-extrabold text-white">
                {request.hospital}
              </Text>
              <Text className="text-sm text-white/90">
                {request.city} · {formatDateTime(request.requiredAt)}
              </Text>
            </View>
            {request.urgency === "URGENT" && !fulfilled && !closed ? (
              <View className="rounded-full border border-white px-3 py-1">
                <Text className="text-xs font-bold text-white">URGENT</Text>
              </View>
            ) : null}
          </View>
          <ProgressBar
            value={request.confirmedUnits}
            max={request.unitsNeeded}
            trackClassName="bg-white/30"
            fillClassName="bg-white"
          />
          <Text className="text-sm font-bold text-white">
            {request.confirmedUnits} of {request.unitsNeeded} units confirmed
          </Text>
        </View>

        <Text className="mt-1 text-xl font-extrabold text-ink">
          Donor responses
        </Text>

        {responses.length === 0 ? (
          <View className="items-center rounded-2xl border border-line bg-white p-6">
            <Text className="text-sm text-muted">
              No matched donors found yet for this request.
            </Text>
          </View>
        ) : (
          <View className="gap-3">
            {responses.map((d) => {
              const badge = STATUS_BADGE[d.status];
              const donationId = confirmedDonationIds[d.id];
              return (
                <View
                  key={d.id}
                  className="gap-3 rounded-2xl border border-line bg-white p-4"
                >
                  <View className="flex-row items-center gap-3">
                    <Avatar
                      letter={d.donorName.charAt(0).toUpperCase()}
                      muted={d.status === "REJECTED"}
                    />
                    <View className="flex-1">
                      <Text className="text-base font-extrabold text-ink">
                        {d.donorName}
                      </Text>
                      <Text className="text-sm text-muted">
                        {d.bloodGroup ? fromApiBloodGroup(d.bloodGroup) : "—"} ·{" "}
                        {d.isVerified ? "Verified donor" : "Unverified"}
                      </Text>
                    </View>
                    <Badge label={badge.label} tone={badge.tone} />
                  </View>

                  {d.status === "ACCEPTED" && !fulfilled && !closed ? (
                    <View className="flex-row gap-3">
                      {d.phone ? (
                        <View className="flex-1">
                          <PrimaryButton
                            title="WhatsApp"
                            variant="outlineSuccess"
                            size="sm"
                            onPress={() => openWhatsApp(d.phone!)}
                          />
                        </View>
                      ) : null}
                      <View className="flex-1">
                        <PrimaryButton
                          title="Confirm donation"
                          size="sm"
                          loading={busyId === d.id}
                          onPress={() => handleConfirmDonation(d.id)}
                        />
                      </View>
                    </View>
                  ) : null}

                  {d.status === "DONATION_CONFIRMED" &&
                  donationId &&
                  !reviewedDonations[donationId] ? (
                    <View className="border-t border-line pt-3">
                      {reviewingDonationId === donationId ? (
                        <View className="gap-3">
                          <View className="flex-row items-center gap-2">
                            <Text className="text-sm font-bold text-ink">
                              Rating:
                            </Text>
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Pressable
                                key={star}
                                onPress={() => setRating(star)}
                              >
                                <Ionicons
                                  name={star <= rating ? "star" : "star-outline"}
                                  size={22}
                                  color="#D49B00"
                                />
                              </Pressable>
                            ))}
                          </View>
                          <TextField
                            label="Comment (optional)"
                            placeholder="Thank you for donating!"
                            value={reviewComment}
                            onChangeText={setReviewComment}
                          />
                          <PrimaryButton
                            title="Submit review"
                            size="sm"
                            loading={busyId === donationId}
                            onPress={handleSubmitReview}
                          />
                        </View>
                      ) : (
                        <PrimaryButton
                          title="Rate donor"
                          variant="outline"
                          size="sm"
                          onPress={() => setReviewingDonationId(donationId)}
                        />
                      )}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}

        {pendingCount > 0 && !fulfilled && !closed ? (
          <Text className="text-xs leading-4 text-muted">
            {pendingCount} more donors notified, response pending. Only
            confirmed donations count towards fulfilment.
          </Text>
        ) : null}

        {!fulfilled && !closed ? (
          <View className="mt-2 gap-3">
            <PrimaryButton
              title="Close as fulfilled (after all units confirmed)"
              disabled={!canFulfil}
              loading={busyId === "fulfil"}
              onPress={handleFulfil}
            />
            <PrimaryButton
              title="Edit request"
              variant="outline"
              onPress={() =>
                router.push({
                  pathname: "/edit-request",
                  params: { id: request.id },
                })
              }
            />
            <PrimaryButton
              title="Close request"
              variant="outline"
              loading={busyId === "close"}
              onPress={handleClose}
            />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
