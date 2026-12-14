import React, { useState, useCallback, useEffect } from "react";
import { View, Text, FlatList, ActivityIndicator, StyleSheet, Pressable, Platform } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { auth } from "../firebase";
import FilterModal from "../components/FilterModal";
import SearchBar from "../components/SearchBar";
import EventCard from "../components/EventCard";
import { Glass, ICE, MAUVE } from "../components/Glass";

export default function SavedEventsScreen({ navigation }) {
  const [savedEvents, setSavedEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savedEventIds, setSavedEventIds] = useState([]);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [user, setUser] = useState(null);
  const [filterWheelchair, setFilterWheelchair] = useState(false);
  const [filterSober, setFilterSober] = useState(false);
  const [filterFamily, setFilterFamily] = useState(false);
  const [advancedFilterVisible, setAdvancedFilterVisible] = useState(false);
  const [filterLocation, setFilterLocation] = useState("");
  const [selectedCities, setSelectedCities] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedDateFilter, setSelectedDateFilter] = useState(null);

  // Listen to auth state
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((u) => setUser(u));
    return unsubscribe;
  }, []);

  // Fetch saved events from backend
  const fetchSavedEvents = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch("http://127.0.0.1:5000/api/user/saved-events", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.saved_events) {
        const events = data.saved_events.map((ev) => ({
          ...ev,
          saved: true,
          title: ev.title || ev.name || "Untitled Event",
        }));
        setSavedEvents(events);
        setSavedEventIds(events.map((e) => e.id));
        await AsyncStorage.setItem("savedEvents", JSON.stringify(events));
      }
    } catch (err) {
      console.error("Error fetching saved events:", err);
    }
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => {
      if (user) fetchSavedEvents();
      setSearchKeyword("");
      setFilterWheelchair(false);
      setFilterSober(false);
      setFilterFamily(false);
      setSelectedCities([]);
      setSelectedCategories([]);
      setSelectedDateFilter(null);
    }, [user])
  );

  // Toggle save/un-save event
  const toggleSave = async (event) => {
    const isSaved = savedEventIds.includes(event.id);
    const action = isSaved ? "remove" : "add";
    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();
      await fetch("http://127.0.0.1:5000/api/user/saved-events", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: event.id, source: event.source, action }),
      });
      const updatedEvents = isSaved
        ? savedEvents.filter((e) => e.id !== event.id)
        : [...savedEvents, { ...event, saved: true }];
      setSavedEvents(updatedEvents);
      setSavedEventIds(updatedEvents.map((e) => e.id));
      await AsyncStorage.setItem("savedEvents", JSON.stringify(updatedEvents));
    } catch (err) {
      console.error("Error toggling save:", err);
    }
  };

  const filteredEvents = savedEvents.filter((event) => {
    const query = searchKeyword.toLowerCase().trim();

    const keywordMatch =
      (event.title?.toLowerCase().includes(query) ?? false) ||
      (event.venue?.name?.toLowerCase().includes(query) ?? false) ||
      (event.venue?.city?.toLowerCase().includes(query) ?? false) ||
      (event.venue?.street_address?.toLowerCase().includes(query) ?? false) ||
      (event.location_name?.toLowerCase().includes(query) ?? false) ||
      (event.time?.toLowerCase().includes(query) ?? false) ||
      (event.description?.replace(/\s+/g, " ").toLowerCase().includes(query) ?? false);

    const accessibility = Array.isArray(event.accessibility) ? event.accessibility : [];
    const wheelchairMatch = !filterWheelchair || accessibility.some((a) => ["wheelchair_accessible", "accesible_silla_ruedas"].includes(a));
    const soberMatch = !filterSober || accessibility.some((a) => ["sober_friendly", "ambiente_sobrio"].includes(a));
    const familyMatch = !filterFamily || accessibility.some((a) => ["family_friendly", "amigable_familia"].includes(a));

    const eventCity = (event.venue?.city || "").toLowerCase();
    const locationMatch =
      selectedCities.length === 0 || selectedCities.map((c) => c.toLowerCase()).includes(eventCity);

    const matchesCategory =
      selectedCategories.length === 0 ||
      (event.categories || []).some((cat) => selectedCategories.includes(cat));

    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const eventStart = new Date(event.datetime_local);
    eventStart.setHours(0, 0, 0, 0);
    const eventEnd = event.end_date ? new Date(event.end_date) : eventStart;
    eventEnd.setHours(0, 0, 0, 0);

    let matchesDate = true;

    if (selectedDateFilter === "Today") {
      matchesDate = eventStart <= now && eventEnd >= now;
    } else if (selectedDateFilter === "Tomorrow") {
      const tomorrow = new Date(now);
      tomorrow.setDate(now.getDate() + 1);
      matchesDate = eventStart <= tomorrow && eventEnd >= tomorrow;
    } else if (selectedDateFilter === "This Week") {
      const endOfWeek = new Date(now);
      endOfWeek.setDate(now.getDate() + 7);
      matchesDate = eventStart <= endOfWeek && eventEnd >= now;
    } else if (selectedDateFilter === "Next Week") {
      const startNextWeek = new Date(now);
      startNextWeek.setDate(now.getDate() + 7);
      const endNextWeek = new Date(now);
      endNextWeek.setDate(now.getDate() + 14);
      matchesDate = eventStart <= endNextWeek && eventEnd >= startNextWeek;
    } else if (selectedDateFilter === "This Weekend") {
      const friday = new Date(now);
      friday.setDate(now.getDate() + ((5 - now.getDay() + 7) % 7));
      const sunday = new Date(friday);
      sunday.setDate(friday.getDate() + 2);
      matchesDate = eventStart <= sunday && eventEnd >= friday;
    }

    return keywordMatch && wheelchairMatch && soberMatch && familyMatch && locationMatch && matchesCategory && matchesDate;
  });

  const availableCities = Array.from(
    new Set(filteredEvents.map((e) => e.venue?.city).filter(Boolean))
  ).sort();

  const availableCategories = Array.from(
    new Set(filteredEvents.flatMap((e) => e.categories || []).filter(Boolean))
  ).sort();

  const renderEvent = ({ item }) => (
    <EventCard
      event={item}
      isSaved={savedEventIds.includes(item.id)}
      showCity={true}
      onToggleSave={toggleSave}
      onPress={() =>
        navigation.push("EventDetails", {
          event: item,
          city: item.venue?.city,
          isSaved: savedEventIds.includes(item.id),
        })
      }
    />
  );

  if (loading && savedEvents.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={ICE} />
        <Text style={styles.emptyText}>Loading saved events...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.headerContainer}>
        <Text style={styles.header}>Saved Events</Text>
        <View style={styles.headerButtons}>
          <Pressable
            onPress={() => setAdvancedFilterVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Filters"
          >
            <Glass interactive tint="rgba(255,255,255,0.5)" style={styles.headerButton}>
              <MaterialIcons name="tune" size={22} color={MAUVE} />
            </Glass>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate("SavedEventsCalendar", { savedEvents, savedEventIds })}
            accessibilityRole="button"
            accessibilityLabel="Calendar view"
          >
            <Glass interactive tint="rgba(255,255,255,0.5)" style={styles.headerButton}>
              <Ionicons name="calendar-outline" size={22} color={MAUVE} />
            </Glass>
          </Pressable>
        </View>
      </View>

      <SearchBar
        query={searchKeyword}
        onChangeQuery={setSearchKeyword}
        placeholder="Search by keyword, time, city..."
      />

      <FlatList
        contentContainerStyle={styles.list}
        data={filteredEvents}
        keyExtractor={(item, index) => `${item.source}-${item.id}-${index}`}
        renderItem={renderEvent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<Text style={styles.emptyText}>No saved events found.</Text>}
      />

      <FilterModal
        visible={advancedFilterVisible}
        onClose={() => setAdvancedFilterVisible(false)}
        filterWheelchair={filterWheelchair}
        setFilterWheelchair={setFilterWheelchair}
        filterSober={filterSober}
        setFilterSober={setFilterSober}
        filterFamily={filterFamily}
        setFilterFamily={setFilterFamily}
        filterLocation={filterLocation}
        setFilterLocation={setFilterLocation}
        savedEvents={savedEvents}
        selectedCities={selectedCities}
        setSelectedCities={setSelectedCities}
        availableCities={availableCities}
        selectedCategories={selectedCategories}
        availableCategories={availableCategories}
        setSelectedCategories={setSelectedCategories}
        savedEventsPage={true}
        selectedDateFilter={selectedDateFilter}
        setSelectedDateFilter={setSelectedDateFilter}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f5f6f8" },
  headerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "android" ? 30 : 0,
    marginBottom: 10,
  },
  header: {
    fontSize: 26,
    fontWeight: "600",
    color: MAUVE,
    fontFamily: Platform.OS === "ios" ? "Helvetica" : "sans-serif",
  },
  headerButtons: { flexDirection: "row", alignItems: "center" },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginLeft: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  list: { paddingTop: 4, paddingHorizontal: 16, paddingBottom: 140 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#f5f6f8" },
  emptyText: { textAlign: "center", marginTop: 20, fontSize: 16, color: MAUVE },
});