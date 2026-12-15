import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  StyleSheet,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
} from "react-native";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { useNavigation, useRoute } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Glass, ICE, WHITE, MAUVE, MAUVE_PLACEHOLDER } from "../components/Glass";

// Accessibility filters
const ACCESSIBILITY_FILTERS = [
  "Family-Friendly",
  "Sober-Friendly",
  "Wheelchair Accessible",
];

const API_URL = process.env.EXPO_PUBLIC_API_URL;

const FIELD_TINT = "rgba(42,159,204,0.08)";
const SUBMIT_TINT = "rgba(42,159,204,0.9)";

function IcyBackground() {
  return (
    <LinearGradient
      colors={["#dff1f9", "#f2f9fc", "#ffffff"]}
      locations={[0, 0.45, 1]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={StyleSheet.absoluteFill}
    />
  );
}

export default function AccessibilityFiltersScreen() {
  const [user, setUser] = useState(null);
  const [filters, setFilters] = useState([]);
  const [search, setSearch] = useState("");
  const [filteredFilters, setFilteredFilters] = useState(ACCESSIBILITY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const navigation = useNavigation();
  const route = useRoute();
  const firstTime = route.params?.firstTime;

  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        if (!firstTime) {
          setLoading(true);
          await fetchFilters(u);
          setLoading(false);
        } else {
          setLoading(false);
        }
      } else {
        setUser(null);
        setLoading(false);
      }
    });
    return unsubscribe;
  }, [firstTime]);

  const safeJsonParse = async (res) => {
    try {
      const text = await res.text();
      return text ? JSON.parse(text) : {};
    } catch (e) {
      console.warn("⚠️ JSON parse failed:", e);
      return {};
    }
  };

  const fetchFilters = async (firebaseUser) => {
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch(`${API_URL}/user/accessibility-filters`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await safeJsonParse(res);
      if (res.ok) {
        setFilters(data.filters || []);
      } else if (data.error === "User not found") {
        setFilters([]);
      } else {
        console.error("Failed to fetch filters:", data.error);
      }
    } catch (err) {
      console.error("Fetch error:", err);
      Alert.alert("Error", "Failed to load filters.");
    } finally {
      setLoading(false);
    }
  };

  const toggleFilter = (item) => {
    setFilters((prev) =>
      prev.includes(item) ? prev.filter((p) => p !== item) : [...prev, item]
    );
  };

  const saveFilters = async () => {
    if (!user) {
      Alert.alert("Error", "User not logged in.");
      return;
    }
    try {
      setSaving(true);
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/user/accessibility-filters`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ filters }),
      });

      const data = await safeJsonParse(res);
      if (res.ok) {
        if (firstTime) {
          navigation.replace("Location", { firstTime: true });
        } else {
          navigation.replace("MainTabs", { screen: "Profile" });
        }
      } else {
        Alert.alert("Error", data.error || "Failed to save filters.");
      }
    } catch (err) {
      console.error("Save error:", err);
      Alert.alert("Network Error", err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleExit = () => {
    navigation.navigate("MainTabs", { screen: "Profile" });
  };

  const handleSearch = (text) => {
    setSearch(text);
    const filtered = ACCESSIBILITY_FILTERS.filter((f) =>
      f.toLowerCase().includes(text.toLowerCase())
    );
    setFilteredFilters(filtered);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <IcyBackground />
        <ActivityIndicator size="large" color={ICE} />
        <Text style={styles.loadingText}>Loading your filters...</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <IcyBackground />
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Select Accessibility Filters</Text>

        <Glass tint={FIELD_TINT} style={styles.searchField}>
          <Ionicons name="search-outline" size={18} color={MAUVE_PLACEHOLDER} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search filters..."
            placeholderTextColor={MAUVE_PLACEHOLDER}
            value={search}
            onChangeText={handleSearch}
          />
        </Glass>

        <View style={styles.chipsWrap}>
          {filteredFilters.map((item) => {
            const selected = filters.includes(item);
            return (
              <TouchableOpacity
                key={item}
                activeOpacity={0.7}
                style={[styles.chip, selected && styles.chipSelected]}
                onPress={() => toggleFilter(item)}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Pressable
          onPress={saveFilters}
          disabled={saving}
          style={({ pressed }) => [styles.saveWrap, pressed && { opacity: 0.85 }]}
        >
          <Glass interactive tint={SUBMIT_TINT} style={styles.button}>
            <Text style={styles.saveText}>{saving ? "Saving..." : "Save Filters"}</Text>
          </Glass>
        </Pressable>

        <Pressable
          onPress={handleExit}
          style={({ pressed }) => [styles.exitWrap, pressed && { opacity: 0.85 }]}
        >
          <Glass interactive tint={FIELD_TINT} style={styles.button}>
            <Text style={styles.exitText}>Exit</Text>
          </Glass>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: { marginTop: 12, fontSize: 15, color: MAUVE, opacity: 0.7 },
  container: {
    paddingTop: 80,
    paddingBottom: 60,
    paddingHorizontal: 22,
  },
  title: {
    fontSize: 26,
    fontWeight: "400",
    letterSpacing: 0.3,
    color: MAUVE,
    marginBottom: 20,
  },
  searchField: {
    width: "100%",
    height: 48,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 18,
  },
  searchInput: {
    flex: 1,
    height: 48,
    marginLeft: 10,
    fontSize: 16,
    fontWeight: "400",
    color: MAUVE,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: "rgba(42,159,204,0.08)",
    borderWidth: 1,
    borderColor: "rgba(42,159,204,0.28)",
  },
  chipSelected: {
    backgroundColor: ICE,
    borderColor: ICE,
  },
  chipText: { fontSize: 14, fontWeight: "400", color: MAUVE },
  chipTextSelected: { color: WHITE, fontWeight: "500" },
  saveWrap: { width: "100%", marginTop: 28 },
  exitWrap: { width: "100%", marginTop: 12 },
  button: {
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  saveText: {
    fontSize: 16,
    fontWeight: "500",
    letterSpacing: 0.5,
    color: WHITE,
  },
  exitText: {
    fontSize: 16,
    fontWeight: "400",
    letterSpacing: 0.5,
    color: MAUVE,
  },
});