import React, { useEffect, useState } from "react";
import {
  ScrollView,
  View,
  Text,
  Image,
  Linking,
  StyleSheet,
  Modal,
  Pressable,
  TouchableOpacity,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { onAuthStateChanged } from "firebase/auth";
import { useFocusEffect } from "@react-navigation/native";
import alcFreeIcon from "../assets/alcfree.png";
import { auth } from "../firebase";
import AddToCalendarButton from "../components/AddToCalendarButton";
import ReviewSection from "../components/ReviewSection";
import { formatEventSource } from "../utils/formatEventSource";
import { Glass, ICE, WHITE, MAUVE } from "../components/Glass";

const API_URL = process.env.EXPO_PUBLIC_API_URL;

const FIELD_TINT = "rgba(42,159,204,0.08)";
const SUBMIT_TINT = "rgba(42,159,204,0.9)";
const BUTTON_TINT = "rgba(255,255,255,0.45)";
const FAMILY = "#d66bcf";
const SPANISH_TAGS = ["accesible_silla_ruedas", "ambiente_sobrio", "amigable_familia"];

export default function EventDetailsScreen({ route, navigation }) {
  const { event, city, isSaved, savedEventIds: initialSavedIds = [] } = route.params;
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState(null);
  const eventDate = event.datetime_local ? new Date(event.datetime_local) : null;
  // FIRST RENDER: use navigation param (correct from list screen)
  const [savedEventIds, setSavedEventIds] = useState(
    initialSavedIds.length ? initialSavedIds : (isSaved ? [event.id] : [])
  );
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [eventReviews, setEventReviews] = useState([]);
  const [selectedAccessibility, setSelectedAccessibility] = useState(null);

  // Only auth listener, NO saved events fetch (that was causing the flip)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      if (u) setUser(u);
    });
    return unsubscribe;
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      if (eventReviews.length > 0) return;
      if (!event?.id) return;
      const fetchReviews = async () => {
        try {
          const res = await fetch(`${API_URL}/reviews/event/${event.id}`);
          const data = await res.json();
          const sortedReviews = (data.reviews || [])
            .map(r => ({ ...r, _id: r._id || r.id }))
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)); // newest first
          setEventReviews(sortedReviews);
        } catch (err) {
          console.error("Error fetching reviews:", err);
        }
      };
      fetchReviews();
    }, [event.id, event.source])
  );

  const toggleSave = () => {
    if (!user) return;

    const isSavedNow = savedEventIds.includes(event.id);

    // INSTANT UI update
    setSavedEventIds(prev =>
      isSavedNow ? prev.filter(id => id !== event.id) : [...prev, event.id]
    );

    // Background network call
    (async () => {
      try {
        const idToken = await user.getIdToken();
        await fetch(`${API_URL}/user/saved-events`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            id: event.id,
            source: event.source,
            action: isSavedNow ? "remove" : "add",
          }),
        });
      } catch (err) {
        console.error("Error saving event:", err);
      }
    })();
  };

  const nonEmptyItems = (arr) =>
    Array.isArray(arr) ? arr.filter(item => item != null && item.trim() !== "") : [];

  const capitalizeWords = (str) =>
    str
      .toLowerCase()
      .split(" ")
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

  const spanishCities = ["Madrid", "Barcelona", "Valencia"];
  const isSpanishCity = spanishCities.includes(city);
  const saved = savedEventIds.includes(event.id);

  const categories = nonEmptyItems(event.categories);
  const accessibility = nonEmptyItems(event.accessibility);
  const has = (...tags) => tags.some(t => accessibility.includes(t));
  const spanishTags = has(...SPANISH_TAGS);

  const sourceName = event.source ? formatEventSource(event.source) : "";
  const isTicketSite = event.source === "ticketmaster" || event.source === "seatgeek";
  const action = isTicketSite
    ? (isSpanishCity ? "Ver entradas" : "View Tickets")
    : (isSpanishCity ? "Ver más información" : "View More Information");
  const buttonLabel = sourceName
    ? `${action} ${isSpanishCity ? "en" : "on"} ${sourceName}`
    : action;

  // --- REVIEW HANDLERS ---
  const handleAddReviewForEvent = (newReview) => {
    setEventReviews(prev => [
      { ...newReview, _id: newReview._id || newReview.id, created_at: newReview.created_at || new Date().toISOString(), city: event.city },
      ...prev
    ]);
  };

  const handleUpdateReview = (updatedReview) => {
    setEventReviews(prev =>
      prev.map(r => r._id === updatedReview._id ? updatedReview : r)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    );
  };

  const handleDeleteReview = (deletedReview) => {
    setEventReviews(prev =>
      prev.filter(r => r._id !== deletedReview._id)
    );
  };

  const accessibilityInfo = (tag) => {
    const es = SPANISH_TAGS.includes(tag);
    switch (tag) {
      case "wheelchair_accessible":
      case "accesible_silla_ruedas":
        return {
          icon: <MaterialCommunityIcons name="wheelchair-accessibility" size={20} color={ICE} />,
          text: es ? "un evento accesible en silla de ruedas." : "an event that is wheelchair accessible.",
        };
      case "sober_friendly":
      case "ambiente_sobrio":
        return {
          icon: <Image source={alcFreeIcon} style={styles.smallImage} resizeMode="contain" />,
          text: es ? "un evento pensado para personas que prefieren un entorno sobrio." : "an event that is suitable for people who prefer a sober-friendly environment.",
        };
      case "family_friendly":
      case "amigable_familia":
        return {
          icon: <MaterialCommunityIcons name="human-male-female-child" size={20} color={FAMILY} />,
          text: es ? "un evento amigable para familias." : "a family-friendly event.",
        };
      default:
        return { icon: null, text: "" };
    }
  };

  return (
    <View style={styles.root}>
      {/* Pale icy backdrop */}
      <LinearGradient
        colors={["#dff1f9", "#f2f9fc", "#ffffff"]}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + 56, paddingBottom: insets.bottom + 60 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {event.image && (
          <Image source={{ uri: event.image }} style={styles.image} />
        )}

        <Text style={styles.title}>{event.title}</Text>

        <Glass tint={FIELD_TINT} style={styles.panel}>
          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={17} color={ICE} />
            <Text style={styles.infoText}>
              <Text style={styles.infoLabel}>{isSpanishCity ? "Duración: " : "Duration: "}</Text>
              {event.datetime_local}
              {event.end_date && event.end_date !== event.datetime_local
                ? isSpanishCity ? ` a ${event.end_date}` : ` to ${event.end_date}`
                : ""}
            </Text>
          </View>

          {!!event.time && (
            <View style={styles.infoRow}>
              <Ionicons name="time-outline" size={17} color={ICE} />
              <Text style={styles.infoText}>
                <Text style={styles.infoLabel}>{isSpanishCity ? "Hora: " : "Time: "}</Text>
                {event.time}
              </Text>
            </View>
          )}

          {!!event.venue?.name && (
            <View style={styles.infoRow}>
              <Ionicons name="business-outline" size={17} color={ICE} />
              <Text style={styles.infoText}>
                <Text style={styles.infoLabel}>{isSpanishCity ? "Lugar: " : "Venue: "}</Text>
                {event.venue.name}
              </Text>
            </View>
          )}

          {!!event.venue?.street_address && (
            <TouchableOpacity
              style={styles.infoRow}
              onPress={() =>
                Linking.openURL(
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.venue.street_address + ", " + event.venue.city)}`
                )
              }
            >
              <Ionicons name="location-outline" size={17} color={ICE} />
              <Text style={[styles.infoText, styles.link]}>
                {capitalizeWords(event.venue.street_address + ", " + event.venue.city)}
              </Text>
            </TouchableOpacity>
          )}
        </Glass>

        {!!event.description && (
          <Glass tint={FIELD_TINT} style={styles.panel}>
            <Text style={styles.description}>
              {showFullDescription || event.description.length <= 310
                ? event.description
                : event.description.slice(0, 310) + "..."}
            </Text>

            {event.description.length > 310 && (
              <TouchableOpacity onPress={() => setShowFullDescription(!showFullDescription)}>
                <Text style={styles.readMore}>
                  {showFullDescription
                    ? (isSpanishCity ? "Leer menos" : "Read Less")
                    : (isSpanishCity ? "Leer más" : "Read More")}
                </Text>
              </TouchableOpacity>
            )}
          </Glass>
        )}

        {event.performers?.length > 0 && (
          <Glass tint={FIELD_TINT} style={styles.panel}>
            <Text style={styles.sectionLabel}>{isSpanishCity ? "Artistas" : "Performers"}</Text>
            {event.performers.map((p, i) => (
              <Text key={i} style={styles.performer}>{p.name}</Text>
            ))}
          </Glass>
        )}

        {categories.length > 0 && (
          <Glass tint={FIELD_TINT} style={styles.panel}>
            <Text style={styles.sectionLabel}>{isSpanishCity ? "Categorías" : "Categories"}</Text>
            <View style={styles.tagWrap}>
              {categories.map((cat, i) => (
                <View key={i} style={styles.tag}>
                  <Text style={styles.tagText}>{cat}</Text>
                </View>
              ))}
            </View>
          </Glass>
        )}

        {accessibility.length > 0 && (
          <Glass tint={FIELD_TINT} style={styles.panel}>
            <Text style={styles.sectionLabel}>{spanishTags ? "Accesibilidad" : "Accessibility"}</Text>
            <View style={styles.accessibilityRow}>
              {has("wheelchair_accessible", "accesible_silla_ruedas") && (
                <View style={styles.accessibilityPill}>
                  <MaterialCommunityIcons name="wheelchair-accessibility" size={26} color={ICE} />
                </View>
              )}
              {has("sober_friendly", "ambiente_sobrio") && (
                <View style={styles.accessibilityPill}>
                  <Image source={alcFreeIcon} style={styles.pillImage} resizeMode="contain" />
                </View>
              )}
              {has("family_friendly", "amigable_familia") && (
                <View style={styles.accessibilityPill}>
                  <MaterialCommunityIcons name="human-male-female-child" size={26} color={FAMILY} />
                </View>
              )}
              <TouchableOpacity
                onPress={() => setSelectedAccessibility(event.accessibility)}
                accessibilityLabel="Accessibility information"
                style={styles.helpButton}
              >
                <Text style={styles.helpText}>?</Text>
              </TouchableOpacity>
            </View>
          </Glass>
        )}

        {event.url ? (
          <Pressable
            onPress={() => Linking.openURL(event.url)}
            style={({ pressed }) => pressed && { opacity: 0.85 }}
          >
            <Glass interactive tint={SUBMIT_TINT} style={styles.button}>
              <Text style={styles.buttonText}>{buttonLabel}</Text>
            </Glass>
          </Pressable>
        ) : !!sourceName && (
          <Text style={styles.source}>{isSpanishCity ? "Fuente: " : "Source: "}{sourceName}</Text>
        )}

        <View style={styles.reviews}>
          <ReviewSection
            reviews={eventReviews}
            currentUserId={user?.uid}
            showAddButton={true}
            user={user}
            event={event}
            navigation={navigation}
            genericMode={true}
            onAddReview={handleAddReviewForEvent}
            onUpdateReview={handleUpdateReview}
            onDeleteReview={handleDeleteReview}
          />
        </View>
      </ScrollView>

      {/* Floating glass buttons: outside the ScrollView, so they stay put */}
      <View style={[styles.topBar, { top: insets.top + 6 }]} pointerEvents="box-none">
        <Pressable onPress={() => navigation.goBack()} accessibilityLabel="Go back">
          <Glass interactive tint={BUTTON_TINT} style={styles.roundButton}>
            <Ionicons name="chevron-back" size={24} color={MAUVE} />
          </Glass>
        </Pressable>

        <View style={styles.topActions}>
          {eventDate && (
            <Glass interactive tint={BUTTON_TINT} style={styles.roundButton}>
              <AddToCalendarButton event={event} selectedDate={eventDate} />
            </Glass>
          )}
          <Pressable onPress={toggleSave} accessibilityLabel="Save event">
            <Glass interactive tint={BUTTON_TINT} style={styles.roundButton}>
              <Ionicons
                name={saved ? "heart" : "heart-outline"}
                size={24}
                color={saved ? ICE : MAUVE}
              />
            </Glass>
          </Pressable>
        </View>
      </View>

      {/* Glass popup, same style as Profile */}
      <Modal
        transparent
        visible={selectedAccessibility !== null}
        animationType="fade"
        onRequestClose={() => setSelectedAccessibility(null)}
      >
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <BlurView intensity={70} tint="light" style={StyleSheet.absoluteFill} />
            <Glass tint="rgba(255,255,255,0.3)" style={StyleSheet.absoluteFill} />

            <Text style={styles.sheetTitle}>
              {spanishTags ? "Este evento ha sido categorizado como:" : "This event has been categorized as:"}
            </Text>

            {nonEmptyItems(selectedAccessibility).map((tag) => {
              const { icon, text } = accessibilityInfo(tag);
              return (
                <View key={tag} style={styles.sheetRow}>
                  {icon}
                  <Text style={styles.sheetText}>{text}</Text>
                </View>
              );
            })}

            <Pressable onPress={() => setSelectedAccessibility(null)} style={styles.closeWrap}>
              <Glass interactive tint="rgba(255,255,255,0.35)" style={styles.closeButton}>
                <Text style={styles.closeText}>{spanishTags ? "Cerrar" : "Close"}</Text>
              </Glass>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { paddingHorizontal: 22 },

  topBar: {
    position: "absolute",
    left: 18,
    right: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  topActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  image: { width: "100%", height: 250, borderRadius: 22, marginTop: 12 },
  title: {
    fontSize: 26,
    fontWeight: "400",
    letterSpacing: 0.3,
    lineHeight: 32,
    color: MAUVE,
    marginTop: 18,
    marginBottom: 4,
  },

  panel: { borderRadius: 18, padding: 16, marginTop: 12 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "500",
    letterSpacing: 1.4,
    textTransform: "uppercase",
    color: MAUVE,
    opacity: 0.55,
    marginBottom: 10,
  },

  infoRow: { flexDirection: "row", alignItems: "flex-start", paddingVertical: 4 },
  infoText: { flex: 1, marginLeft: 8, fontSize: 15, lineHeight: 20, color: MAUVE },
  infoLabel: { fontWeight: "500" },
  link: { color: ICE, textDecorationLine: "underline" },

  description: { fontSize: 15, lineHeight: 22, color: MAUVE },
  readMore: { marginTop: 8, fontSize: 15, fontWeight: "500", color: ICE },
  performer: { fontSize: 14, color: MAUVE, marginBottom: 2 },

  tagWrap: { flexDirection: "row", flexWrap: "wrap" },
  tag: {
    backgroundColor: "rgba(42,159,204,0.10)",
    borderWidth: 1,
    borderColor: "rgba(42,159,204,0.28)",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 6,
    marginBottom: 6,
  },
  tagText: { fontSize: 14, color: MAUVE },

  accessibilityRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  accessibilityPill: {
    width: 40,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(42,159,204,0.09)",
    borderWidth: 1,
    borderColor: "rgba(42,159,204,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  pillImage: { width: 26, height: 26 },
  smallImage: { width: 20, height: 20 },
  helpButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(42,159,204,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  helpText: { fontWeight: "600", color: ICE },

  source: { marginTop: 18, fontSize: 13, color: MAUVE, opacity: 0.55 },
  button: {
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    marginTop: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { textAlign: "center", fontSize: 16, fontWeight: "500", letterSpacing: 0.5, color: WHITE },
  reviews: { marginTop: 60, marginBottom: 20 },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(20,60,90,0.35)",
    justifyContent: "center",
    alignItems: "center",
  },
  sheet: {
    width: "85%",
    maxWidth: 360,
    borderRadius: 28,
    padding: 22,
    overflow: "hidden",
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: "600",
    textAlign: "center",
    color: MAUVE,
    marginBottom: 14,
  },
  sheetRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  sheetText: { flexShrink: 1, fontSize: 14, color: MAUVE },
  closeWrap: { marginTop: 8 },
  closeButton: {
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: { fontSize: 16, fontWeight: "500", color: ICE },
});