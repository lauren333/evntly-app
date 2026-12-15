import React, { useMemo } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  Image,
  Dimensions,
  StyleSheet,
  ScrollView,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import alcFreeIcon from "../assets/alcfree.png";
import { Glass, ICE, MAUVE } from "./Glass";

const CHIP_OFF = "rgba(255,255,255,0.6)";

/* ---------- date helpers ---------- */
export const ALL_DATE_OPTIONS = [
  "Today",
  "Tomorrow",
  "This Week",
  "Next Week",
  "This Weekend",
  "This Month",
];

const dayStart = (v) => {
  const d = new Date(v);
  d.setHours(0, 0, 0, 0);
  return d;
};
const plusDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

// Shared by the screens so chips and results always agree
export function eventMatchesDateOption(event, option) {
  if (!option) return true;
  const now = dayStart(new Date());
  const start = dayStart(event.datetime_local);
  if (isNaN(start.getTime())) return false;
  const end = event.end_date ? dayStart(event.end_date) : start;

  let from, to;
  switch (option) {
    case "Today":
      from = now;
      to = now;
      break;
    case "Tomorrow":
      from = to = plusDays(now, 1);
      break;
    case "This Week":
      from = now;
      to = plusDays(now, 7);
      break;
    case "Next Week":
      from = plusDays(now, 7);
      to = plusDays(now, 14);
      break;
    case "This Weekend": {
      const dow = now.getDay(); // 0 = Sun, 6 = Sat
      if (dow === 0) {
        from = to = now;
      } else if (dow === 6) {
        from = now;
        to = plusDays(now, 1);
      } else {
        from = plusDays(now, 5 - dow); // upcoming Friday
        to = plusDays(from, 2);
      }
      break;
    }
    case "This Month":
      from = now;
      to = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      break;
    default:
      return true;
  }
  return start <= to && end >= from;
}

const toTitleCase = (str) => {
  if (!str) return "";
  return str
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
};

/* ---------- small components (defined OUTSIDE so they don't remount) ---------- */
const Chip = React.memo(function Chip({ label, selected, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, { backgroundColor: selected ? ICE : CHIP_OFF }]}
    >
      <Text style={{ color: selected ? "#fff" : MAUVE, fontWeight: "500" }}>
        {label}
      </Text>
    </Pressable>
  );
});

const IconToggle = ({ active, onPress, children }) => (
  <Pressable onPress={onPress}>
    <View
      style={[styles.iconCircle, { backgroundColor: active ? ICE : CHIP_OFF }]}
    >
      {children}
    </View>
  </Pressable>
);

/* ---------- component ---------- */
export default function FilterModal({
  visible,
  onClose,
  filterWheelchair,
  setFilterWheelchair,
  filterSober,
  setFilterSober,
  filterFamily,
  setFilterFamily,
  savedEvents = [],
  selectedCities = [],
  selectedCategories = [],
  setSelectedCategories,
  setSelectedCities,
  showLocation = true,
  savedEventsPage = false,
  availableCities = [],
  availableCategories = [],
  selectedDateFilter,
  setSelectedDateFilter,
  // events already filtered by everything EXCEPT the date filter
  eventsForDateOptions,
}) {
  const { height: SCREEN_HEIGHT } = Dimensions.get("window");

  const allCities = availableCities;
  const allCategories = availableCategories;

  const dateOptions = useMemo(() => {
    if (!eventsForDateOptions) return ALL_DATE_OPTIONS;
    return ALL_DATE_OPTIONS.filter(
      (opt) =>
        opt === selectedDateFilter ||
        eventsForDateOptions.some((e) => eventMatchesDateOption(e, opt))
    );
  }, [eventsForDateOptions, selectedDateFilter]);

  const toggleDateFilter = (option) => {
    setSelectedDateFilter(selectedDateFilter === option ? null : option);
  };

  const toggleCity = (city) => {
    if (selectedCities.includes(city)) {
      setSelectedCities(selectedCities.filter((c) => c !== city));
    } else {
      setSelectedCities([...selectedCities, city]);
    }
  };

  const toggleCategory = (category) => {
    if (selectedCategories.includes(category)) {
      setSelectedCategories(selectedCategories.filter((c) => c !== category));
    } else {
      setSelectedCategories([...selectedCategories, category]);
    }
  };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { maxHeight: SCREEN_HEIGHT * 0.85 }]}>
          {/* frosted glass layers */}
          <BlurView intensity={70} tint="light" style={StyleSheet.absoluteFill} />
          <Glass tint="rgba(255,255,255,0.3)" style={StyleSheet.absoluteFill} />

          {/* TOP BAR - Reset stays fixed */}
          <View style={styles.topBar}>
            <Pressable
              onPress={() => {
                setFilterWheelchair(false);
                setFilterSober(false);
                setFilterFamily(false);
                if (showLocation) {
                  setSelectedCities([]);
                }
                setSelectedCategories([]);
                setSelectedDateFilter(null);
              }}
              style={{ padding: 6 }}
            >
              <Text style={styles.resetText}>Reset All Filters</Text>
            </Pressable>
          </View>

          {/* SCROLLABLE CONTENT */}
          <ScrollView
            style={{ flexShrink: 1 }}
            showsVerticalScrollIndicator={false}
          >
            {/* Accessibility Filters */}
            <Text style={styles.title}>Accessibility Filters</Text>
            <View style={styles.line} />

            <View style={styles.iconRow}>
              <IconToggle
                active={filterWheelchair}
                onPress={() => setFilterWheelchair((prev) => !prev)}
              >
                <MaterialCommunityIcons
                  name="wheelchair-accessibility"
                  size={30}
                  color={filterWheelchair ? "#fff" : MAUVE}
                />
              </IconToggle>

              <IconToggle
                active={filterSober}
                onPress={() => setFilterSober((prev) => !prev)}
              >
                <Image
                  source={alcFreeIcon}
                  style={{ width: 25, height: 25 }}
                  resizeMode="contain"
                  fadeDuration={0}
                />
              </IconToggle>

              <IconToggle
                active={filterFamily}
                onPress={() => setFilterFamily((prev) => !prev)}
              >
                <MaterialCommunityIcons
                  name="human-male-female-child"
                  size={30}
                  color={filterFamily ? "#fff" : MAUVE}
                />
              </IconToggle>
            </View>

            {/* Location */}
            {showLocation && allCities.length > 0 && (
              <>
                <Text style={styles.title}>Set Location</Text>
                <View style={styles.line} />
                <View style={styles.chipRow}>
                  {allCities.map((city) => (
                    <Chip
                      key={city}
                      label={toTitleCase(city)}
                      selected={selectedCities.includes(city)}
                      onPress={() => toggleCity(city)}
                    />
                  ))}
                </View>
              </>
            )}

            {/* Categories */}
            {allCategories.length > 0 && (
              <>
                <Text style={styles.title}>Set Categories</Text>
                <View style={styles.line} />
                <View style={styles.chipRow}>
                  {allCategories.map((category) => (
                    <Chip
                      key={category}
                      label={toTitleCase(category)}
                      selected={selectedCategories.includes(category)}
                      onPress={() => toggleCategory(category)}
                    />
                  ))}
                </View>
              </>
            )}

            {/* Date */}
            {dateOptions.length > 0 && (
              <>
                <Text style={styles.title}>Set Date</Text>
                <View style={styles.line} />
                <View style={styles.chipRow}>
                  {dateOptions.map((option) => (
                    <Chip
                      key={option}
                      label={option}
                      selected={selectedDateFilter === option}
                      onPress={() => toggleDateFilter(option)}
                    />
                  ))}
                </View>
              </>
            )}
          </ScrollView>

          {/* FIXED FOOTER */}
          <Pressable onPress={onClose} style={{ alignSelf: "stretch", marginTop: 10 }}>
            <Glass
              interactive
              tint="rgba(255,255,255,0.35)"
              style={styles.closeButton}
            >
              <Text style={styles.closeText}>Close</Text>
            </Glass>
          </Pressable>
        </View>
      </View>
    </Modal>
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
    width: "90%",
    borderRadius: 28,
    padding: 22,
    overflow: "hidden",
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: 3,
  },
  resetText: {
    color: ICE,
    fontWeight: "500",
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    color: MAUVE,
    marginBottom: 8,
    alignSelf: "flex-start",
  },
  line: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(74,68,83,0.2)",
    alignSelf: "stretch",
    marginBottom: 18,
  },
  iconRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    marginBottom: 22,
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 14,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    margin: 4,
    borderRadius: 14,
  },
  closeButton: {
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: {
    color: ICE,
    fontWeight: "500",
    fontSize: 16,
  },
});