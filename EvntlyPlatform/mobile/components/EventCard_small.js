import React from "react";
import { View, Text, StyleSheet, Image, Pressable } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import alcFreeIcon from "../assets/alcfree.png";
import AddToCalendarButton from "./AddToCalendarButton";
import { ICE, MAUVE } from "./Glass";
import { formatEventDateRange } from "../utils/formatDate";

export default function EventCardSmall({ event, onPress, selectedDate }) {
  if (!event) return null;

  const time = event.time || "";
  const city = event.venue?.city || "";
  const startDate = event.datetime_local;
  const endDate = event.end_date || startDate;

  const nonEmptyAccessibility = Array.isArray(event?.accessibility)
    ? event.accessibility.filter((i) => i && i.trim() !== "")
    : [];

  const has = (...tags) => tags.some((t) => nonEmptyAccessibility.includes(t));

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.wrapper, pressed && { opacity: 0.9 }]}
    >
      <View style={styles.card}>
        <View style={styles.left}>
          {time ? (
            <Text style={styles.time}>{time}</Text>
          ) : (
            <Text style={styles.noTime}>All day</Text>
          )}
        </View>

        <View style={styles.right}>
          <Text style={styles.title}>{event.title}</Text>
          {/* {!!city && (
            <View style={styles.infoRow}>
              <MaterialCommunityIcons
                name="map-marker-outline"
                size={14}
                color="rgba(74,68,83,0.65)"
              />
              <Text style={styles.meta}>{city}</Text>
            </View>
          )} */}
          {!!city && (
            <Text style={styles.city}>{city}</Text>
          )}

          {!!(event.venue?.name || event.location_name) && (
            <View style={styles.infoRow}>
              <MaterialCommunityIcons
                name="map-marker-outline"
                size={12}
                color={ICE}
              />
              <Text style={styles.meta} numberOfLines={1}>
                {event.venue?.name || event.location_name}
              </Text>
            </View>
          )}

          {/* {startDate && (
            <View style={styles.infoRow}>
              <MaterialCommunityIcons
                name="calendar-blank-outline"
                size={13}
                color="rgba(74,68,83,0.65)"
              />
              <Text style={styles.duration}>
                {formatEventDateRange(
                  startDate,
                  endDate,
                  event.language === "es"
                )}
              </Text>
            </View>
          )} */}

          <View style={styles.accessibilityIcons}>
            {has("wheelchair_accessible", "accesible_silla_ruedas") && (
              <View style={styles.accessibilityPill}>
                <MaterialCommunityIcons
                  name="wheelchair-accessibility"
                  size={14}
                  color={ICE}
                />
              </View>
            )}

            {has("sober_friendly", "ambiente_sobrio") && (
              <View style={styles.accessibilityPill}>
                <Image
                  source={alcFreeIcon}
                  style={styles.soberIcon}
                  resizeMode="contain"
                />
              </View>
            )}

            {has("family_friendly", "amigable_familia") && (
              <View style={styles.accessibilityPill}>
                <MaterialCommunityIcons
                  name="human-male-female-child"
                  size={14}
                  color="#f38aff"
                />
              </View>
            )}
          </View>
        </View>

        <AddToCalendarButton
          event={event}
          selectedDate={selectedDate}
          style={styles.calendarButton}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginVertical: 6,
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 12,
    shadowColor: "#2a6f93",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  left: {
    width: 64,
    justifyContent: "flex-start",
    alignItems: "flex-start",
  },
  time: { fontWeight: "600", color: ICE, fontSize: 13 },
  noTime: { fontSize: 12, color: "rgba(74,68,83,0.45)" },
  right: { flex: 1, paddingLeft: 8, paddingRight: 44 },
  title: { fontWeight: "600", fontSize: 15, color: MAUVE },
  meta: { color: "rgba(74,68,83,0.65)", fontSize: 13 },
  duration: { color: "rgba(74,68,83,0.65)", fontSize: 12 },
  accessibilityIcons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 4,
  },
  accessibilityPill: {
    width: 18,
    height: 18,
    borderRadius: 6,
    backgroundColor: "rgba(42,159,204,0.09)",
    borderWidth: 1,
    borderColor: "rgba(42,159,204,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  city: {
    marginTop: 2,
    fontSize: 14,
    color: "rgba(74,68,83,0.65)",
    fontStyle: "italic",
  },
  soberIcon: {
    width: 13,
    height: 13,
  },
  calendarButton: {
    position: "absolute",
    top: 10,
    right: 10,
    padding: 2,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 3,
  },
});