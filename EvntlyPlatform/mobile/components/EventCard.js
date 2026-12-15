
import React from "react";
import { View, Text, Image, Pressable, StyleSheet, Platform } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import alcFreeIcon from "../assets/alcfree.png";
import { ICE, MAUVE } from "./Glass";
import { formatEventDateRange } from "../utils/formatDate";
import { formatEventSource } from "../utils/formatEventSource";

export default function EventCard({
  event,
  isSaved,
  onToggleSave,
  onPress,
  showCity = true,
}) {
  const nonEmptyItems = (arr) =>
    Array.isArray(arr)
      ? arr.filter((i) => i != null && i.trim() !== "")
      : [];

  const spanishCities = ["Madrid", "Barcelona", "Valencia"];
  const isSpanishCity = spanishCities.includes(event.venue?.city);
  const city = event?.venue?.city;
  const accessibility = nonEmptyItems(event.accessibility);
  const has = (...tags) => tags.some((t) => accessibility.includes(t));

  const dateText = formatEventDateRange(
    event.datetime_local,
    event.end_date,
    isSpanishCity
  );

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.wrapper,
        pressed && { opacity: 0.9 },
      ]}
    >
      <View style={styles.card}>
        {event.image && (
          <View style={styles.imageWrapper}>
            <Image
              source={{ uri: event.image }}
              style={styles.image}
              resizeMode="cover"
            />
          </View>
        )}

        <View style={styles.info}>
          {/* Heart Save */}
          <Pressable
            onPress={() => onToggleSave?.(event)}
            style={styles.heart}
            hitSlop={10}
          >
            <Ionicons
              name={isSaved ? "heart" : "heart-outline"}
              size={24}
              color={isSaved ? ICE : "rgba(74,68,83,0.3)"}
            />
          </Pressable>

          <Text style={styles.name} numberOfLines={2}>
            {event.title}
          </Text>

          {showCity && city && (
            <Text style={styles.city}>{city}</Text>
          )}

          {/* Date */}
          {!!dateText && (
            <View style={styles.row}>
              <Ionicons name="calendar-outline" size={15} color={ICE} />
              <Text style={styles.dateText} numberOfLines={2}>
                {dateText}
              </Text>
            </View>
          )}

          {/* Time */}
          {event.time && (
            <View style={styles.row}>
              <Ionicons name="time-outline" size={15} color={ICE} />
              <Text style={styles.detailText}>{event.time}</Text>
            </View>
          )}

          {/* Venue */}
          {event.venue?.name && (
            <View style={styles.row}>
              <Ionicons name="location-outline" size={15} color={ICE} />
              <Text style={styles.detailText} numberOfLines={1}>
                {event.venue.name}
              </Text>
            </View>
          )}

          {/* Source + Accessibility bubbles */}
          <View style={styles.bottomRow}>
            {!!event.source && (
              <View style={styles.sourcePill}>
                <Text style={styles.sourceText}>{formatEventSource(event.source)}</Text>
              </View>
            )}

            {accessibility.length > 0 && (
              <View style={styles.accessibilityRow}>

                {has("wheelchair_accessible", "accesible_silla_ruedas") && (
                  <View style={styles.accessibilityPill}>
                    <MaterialCommunityIcons
                      name="wheelchair-accessibility"
                      size={20}
                      color={ICE}
                    />
                  </View>
                )}

                {has("sober_friendly", "ambiente_sobrio") && (
                  <View style={styles.accessibilityPill}>
                    <Image
                      source={alcFreeIcon}
                      style={styles.accessibilityImage}
                      resizeMode="contain"
                    />
                  </View>
                )}

                {has("family_friendly", "amigable_familia") && (
                  <View style={styles.accessibilityPill}>
                    <MaterialCommunityIcons
                      name="human-male-female-child"
                      size={20}
                      color="#d66bcf"
                    />
                  </View>
                )}

              </View>
            )}
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 14,
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 22,
    shadowColor: "#2a6f93",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 3,
  },

  imageWrapper: {
    width: 111,
    height: 111,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
  },

  image: {
    width: 110,
    height: 110,
    borderRadius: 16,
  },

  info: {
    flex: 1,
    padding: 12,
    justifyContent: "center",
    paddingRight: 40,
  },

  heart: {
    position: "absolute",
    top: 10,
    right: 10,
    zIndex: 10,
  },

  name: {
    fontWeight: "600",
    fontSize: 16,
    color: MAUVE,
    marginBottom: 2,
    fontFamily: Platform.OS === "ios" ? "Helvetica" : "sans-serif",
  },

  city: {
    marginTop: 2,
    fontSize: 14,
    color: "rgba(74,68,83,0.65)",
    fontStyle: "italic",
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
  },

  dateText: {
    flex: 1,
    marginLeft: 6,
    fontSize: 13.5,
    fontWeight: "500",
    color: MAUVE,
  },

  detailText: {
    flex: 1,
    marginLeft: 6,
    fontSize: 13.5,
    fontWeight: "400",
    color: "rgba(74,68,83,0.75)",
  },

  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 9,
  },

  sourcePill: {
    backgroundColor: "rgba(42,159,204,0.12)",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
  },

  sourceText: {
    color: ICE,
    fontSize: 11.5,
    fontWeight: "600",
  },

  accessibilityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

accessibilityPill: {
  width: 30,
  height: 28,
  borderRadius: 9,
  backgroundColor: "rgba(42,159,204,0.09)",
  borderWidth: 1,
  borderColor: "rgba(42,159,204,0.10)",
  alignItems: "center",
  justifyContent: "center",
  padding: 1,
},

accessibilityImage: {
  width: 20,
  height: 20,
},

accessibilityRow: {
  flexDirection: "row",
  alignItems: "center",
  gap: 5,
},
});
