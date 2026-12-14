import React, { useState } from "react";
import { TouchableOpacity, Alert, Linking, Modal, View, Text, Pressable, StyleSheet, Platform, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Calendar from "expo-calendar";
import { BlurView } from "expo-blur";
import { Glass, ICE, MAUVE } from "./Glass";
import outlookIcon from "../assets/outlook.svg.webp";

const BLUE = "#0492c2";

// YYYY-MM-DD in the phone's own time zone (toISOString would use UTC)
const localDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function AddToCalendarButton({ event, selectedDate, style }) {
  const [visible, setVisible] = useState(false);

  if (!event || !selectedDate) return null;

  const time = event.time || "";
  const location = `${event.venue?.street_address || ""}${event.venue?.street_address && event.venue?.city ? ", " : ""}${event.venue?.city || ""}`;

  // Start/end dates and encoded text shared by all three calendars
  const getDetails = () => {
    const hasTime = !!time;
    const [year, month, day] = localDate(selectedDate).split("-").map(Number);
    let hour = 0, minute = 0;
    if (hasTime) [hour, minute] = time.split(":").map(Number);

    const start = new Date(year, month - 1, day, hour, minute);
    const end = hasTime
      ? new Date(start.getTime() + 60 * 60 * 1000)
      : new Date(year, month - 1, day + 1);

    return {
      hasTime,
      start,
      end,
      title: encodeURIComponent(event.title),
      where: encodeURIComponent(location),
      notes: encodeURIComponent(event.description || ""),
    };
  };

  const addGoogle = () => {
    const { hasTime, start, end, title, where, notes } = getDetails();
    const format = (d) =>
      hasTime ? d.toISOString().replace(/-|:|\.\d\d\d/g, "") : localDate(d).replace(/-/g, "");
    Linking.openURL(
      `https://www.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${format(start)}/${format(end)}&details=${notes}&location=${where}`
    );
  };

  const addOutlook = () => {
    const { hasTime, start, end, title, where, notes } = getDetails();
    const format = (d) => (hasTime ? d.toISOString() : localDate(d));
    Linking.openURL(
      `https://outlook.office.com/calendar/deeplink/compose?subject=${title}&startdt=${format(start)}&enddt=${format(end)}&body=${notes}&location=${where}`
    );
  };

  const addApple = async () => {
    const { hasTime, start, end } = getDetails();
    try {
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission denied", "Cannot access Apple Calendar.");
        return;
      }
      const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
      const defaultCal = calendars.find((cal) => cal.allowsModifications) || calendars[0];
      await Calendar.createEventAsync(defaultCal.id, {
        title: event.title,
        startDate: start,
        endDate: end,
        location,
        notes: event.description || "",
        allDay: !hasTime,
      });
      Alert.alert("Added!", "Event added to Apple Calendar.");
    } catch (err) {
      console.warn("Error adding to Apple Calendar:", err);
      Alert.alert("Error", "Could not add event to Apple Calendar.");
    }
  };

  const options = [
    { label: "Google Calendar", icon: "logo-google", onPress: addGoogle },
    { label: "Apple Calendar", icon: "logo-apple", onPress: addApple },
    { label: "Outlook", image: outlookIcon, onPress: addOutlook },
  ];

  return (
    <>
      <TouchableOpacity
        style={style}
        onPress={() => setVisible(true)}
        accessible
        accessibilityLabel="Add event to calendar"
        accessibilityHint="Lets you choose a calendar to save this event"
      >
        <Ionicons name="add-circle-outline" size={24} color={BLUE} />
      </TouchableOpacity>

      <Modal
        animationType="fade"
        transparent
        visible={visible}
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* frosted glass layers */}
            <BlurView intensity={70} tint="light" style={StyleSheet.absoluteFill} />
            <Glass tint="rgba(255,255,255,0.3)" style={StyleSheet.absoluteFill} />

            <Text style={styles.modalTitle}>Add to calendar</Text>

            {options.map((option) => (
              <Pressable
                key={option.label}
                onPress={() => {
                  setVisible(false);
                  option.onPress();
                }}
                style={styles.optionWrap}
              >
                <Glass interactive tint="rgba(255,255,255,0.35)" style={styles.button}>
                  <View style={styles.optionContent}>
                  {option.image ? (
                    <Image
                      source={option.image}
                      style={styles.calendarIcon}
                      resizeMode="contain"
                    />
                  ) : (
                    <Ionicons name={option.icon} size={20} color={MAUVE} />
                  )}
                  <Text style={styles.optionText}>{option.label}</Text>
                </View>
                </Glass>
              </Pressable>
            ))}

            <Pressable onPress={() => setVisible(false)} style={styles.cancelWrap}>
              <Glass interactive tint="rgba(255,255,255,0.35)" style={styles.button}>
                <Text style={styles.cancelText}>Close</Text>
              </Glass>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(20,60,90,0.35)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "85%",
    borderRadius: 28,
    padding: 22,
    alignItems: "center",
    overflow: "hidden",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 14,
    color: MAUVE,
    fontFamily: Platform.OS === "ios" ? "Helvetica" : "sans-serif",
  },
  optionWrap: { alignSelf: "stretch", marginBottom: 10 },
  optionText: { color: MAUVE, fontWeight: "600", fontSize: 16 },
  optionContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  cancelWrap: { alignSelf: "stretch", marginTop: 6 },
  button: { height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  cancelText: { color: ICE, fontWeight: "500", fontSize: 16 },
  calendarIcon: {
    width: 20,
    height: 20,
  },
});