import React, { useState, useCallback, useEffect } from "react";
import { View, Text, FlatList, ActivityIndicator, StyleSheet, Pressable, Platform } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { auth } from "../firebase";
import FilterModal, { eventMatchesDateOption } from "../components/FilterModal";
import SearchBar from "../components/SearchBar";
import EventCard from "../components/EventCard";
import { eventMatchesKeyword } from "../utils/eventSearch";
import { Glass, ICE, MAUVE } from "../components/Glass";

const API_URL = process.env.EXPO_PUBLIC_API_URL;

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
      const res = await fetch(`${API_URL}/user/saved-events`, {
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
      await fetch(`${API_URL}/user/saved-events`, {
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

  const matchesNonDateFilters = (event) => {
    const keywordMatch = eventMatchesKeyword(event, searchKeyword);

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

    return keywordMatch && wheelchairMatch && soberMatch && familyMatch && locationMatch && matchesCategory;
  };

  // everything except the date filter (this is what the modal needs)
  const filteredExceptDate = savedEvents.filter(matchesNonDateFilters);

  const filteredEvents = filteredExceptDate.filter((event) =>
    eventMatchesDateOption(event, selectedDateFilter)
  );

  // How many filters are on (drives the filter button's active look)
  const activeFilterCount =
    [filterWheelchair, filterSober, filterFamily, selectedDateFilter].filter(Boolean).length +
    selectedCategories.length +
    selectedCities.length;
  const filtersActive = activeFilterCount > 0;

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
            accessibilityLabel={filtersActive ? `Filters, ${activeFilterCount} active` : "Filters"}
          >
            <Glass
              key={filtersActive ? "on" : "off"} // redraw the glass when the tint changes
              interactive
              tint={filtersActive ? ICE : "rgba(255,255,255,0.5)"}
              style={styles.headerButton}
            >
              <MaterialIcons name="tune" size={22} color={filtersActive ? "#fff" : MAUVE} />
            </Glass>
            {filtersActive && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            )}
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
        eventsForDateOptions={filteredExceptDate}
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
  filterBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: ICE,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBadgeText: { fontSize: 10, fontWeight: "700", color: ICE },
  list: { paddingTop: 4, paddingHorizontal: 16, paddingBottom: 140 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#f5f6f8" },
  emptyText: { textAlign: "center", marginTop: 20, fontSize: 16, color: MAUVE },
});