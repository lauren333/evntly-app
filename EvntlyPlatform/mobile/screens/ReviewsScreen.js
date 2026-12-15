import React, { useState, useCallback } from "react";
import { View, ScrollView, Text, Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import ReviewCard from "../components/ReviewCard";
import EditReviewModal from "../components/EditReviewModal";
import ReviewSearchBar from "../components/ReviewSearchBar";
import { ICE, MAUVE } from "../components/Glass";

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export default function ReviewsScreen({ route, navigation }) {
  const { reviews, currentUserId, user, city, genericMode } = route.params;
  const [localReviews, setLocalReviews] = useState(
    (reviews || []).slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  );
  const [filteredReviews, setFilteredReviews] = useState(reviews || []);
  const [sortOption, setSortOption] = useState("newest");
  const [showModal, setShowModal] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [headerHeight, setHeaderHeight] = useState(0);

  const isSpanishCity = ["Madrid", "Barcelona", "Valencia"].includes(city);

  useFocusEffect(
    useCallback(() => {
      const fetchReviews = async () => {
        try {
          if (genericMode) {
            // All reviews for this event
            if (!route.params.eventId) return;
            const res = await fetch(`${API_URL}/reviews/event/${route.params.eventId}`);
            const data = await res.json();
            if (data.reviews) setLocalReviews(data.reviews);
          } else {
            // Profile page: only the user's reviews
            if (!user) return;
            const idToken = await user.getIdToken();
            const res = await fetch(`${API_URL}/reviews/user`, {
              headers: { Authorization: `Bearer ${idToken}` },
            });
            const data = await res.json();
            if (data.reviews) setLocalReviews(data.reviews);
          }
        } catch (err) {
          console.error("Error refreshing reviews:", err);
        }
      };

      fetchReviews();
    }, [user, genericMode, route.params.eventId])
  );

  const avgRating = localReviews.length
    ? localReviews.reduce((sum, r) => sum + r.rating, 0) / localReviews.length
    : 0;

  const filterOptions = [
    { key: "newest", label: isSpanishCity ? "Recientes" : "Newest" },
    { key: "oldest", label: isSpanishCity ? "Antiguas" : "Oldest" },
    { key: "highest", label: isSpanishCity ? "Mejor valoradas" : "Highest" },
    { key: "lowest", label: isSpanishCity ? "Peor valoradas" : "Lowest" },
  ];

  const openModal = (review) => {
    setEditingReview(review);
    setShowModal(true);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.list, { paddingTop: headerHeight }]} showsVerticalScrollIndicator={false}>
          {filteredReviews.map((r) => (
            <View key={r._id} style={styles.card}>
              <ReviewCard
                review={r}
                canEdit={r.user_id === currentUserId}
                onEdit={openModal}
                onDelete={openModal}
                isGeneric={genericMode}
              />
            </View>
          ))}
        </ScrollView>

        <View
          style={styles.floatingHeader}
          onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}
        >
          {/* Solid area: title, summary, chips */}
          <View style={styles.padded}>
            <View style={styles.header}>
              <Text style={styles.headerText}>
                {isSpanishCity ? "Todas las Reseñas" : "All Reviews"}
              </Text>
              <Pressable
                onPress={() => navigation.goBack()}
                accessibilityLabel="Close"
                style={({ pressed }) => (pressed ? styles.pressed : null)}
              >
                <View style={styles.headerButton}>
                  <Ionicons name="close" size={22} color={MAUVE} />
                </View>
              </Pressable>
            </View>

            {genericMode ? (
              <View style={styles.summaryBox}>
                <Text style={styles.summaryText}>
                  {avgRating.toFixed(1)} {isSpanishCity ? "estrellas" : "stars"} | {localReviews.length}{" "}
                  {isSpanishCity ? "opiniones" : "reviews"}
                </Text>
                <View style={styles.stars}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <Ionicons
                      key={i}
                      name={i < Math.round(avgRating) ? "star" : "star-outline"}
                      size={16}
                      color={ICE}
                    />
                  ))}
                </View>
              </View>
            ) : (
              <Text style={styles.count}>
                {localReviews.length} {isSpanishCity ? "opiniones" : "reviews"}
              </Text>
            )}

            <View style={styles.filtersRow}>
              {filterOptions.map((opt) => {
                const active = sortOption === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setSortOption(opt.key)}
                    style={({ pressed }) => [styles.chipWrap, pressed && styles.pressed]}
                  >
                    <View style={[styles.chip, active ? styles.chipActive : styles.chipSolid]}>
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Search bar sits outside the solid area so it stays transparent */}
          <ReviewSearchBar
            reviews={localReviews}
            sortOption={sortOption}
            onResults={setFilteredReviews}
            isSpanish={isSpanishCity}
            genericMode={genericMode}
          />
        </View>
      </View>

      <EditReviewModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        review={editingReview}
        user={user}
        onUpdate={(updated) =>
          setLocalReviews((prev) => prev.map((r) => (r._id === updated._id ? updated : r)))
        }
        onDelete={(deleted) =>
          setLocalReviews((prev) => prev.filter((r) => r._id !== deleted._id))
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f5f6f8", paddingTop: 20 },
  floatingHeader: { position: "absolute", top: 0, left: 0, right: 0, backgroundColor: "#f5f6f8" },
  padded: { paddingHorizontal: 16, backgroundColor: "#f5f6f8" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  headerText: { fontSize: 26, fontWeight: "400", color: MAUVE },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  summaryBox: { backgroundColor: "#fff", borderRadius: 18, padding: 14, marginBottom: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  summaryText: { fontSize: 16, color: MAUVE },
  stars: { flexDirection: "row" },
  count: { fontSize: 14, color: MAUVE, marginBottom: 10 },
  filtersRow: { flexDirection: "row", flexWrap: "wrap" },
  chipWrap: { marginRight: 6, marginBottom: 6 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16 },
  chipSolid: { backgroundColor: "#fff" },
  chipText: { fontSize: 12, fontWeight: "500", color: MAUVE },
  chipActive: { backgroundColor: ICE },
  chipTextActive: { color: "#fff" },
  pressed: { opacity: 0.7 },
  list: { paddingHorizontal: 16, paddingBottom: 40 },
  card: { backgroundColor: "#fff", borderRadius: 18, padding: 10, marginBottom: 10 },
});