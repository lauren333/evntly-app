import React, { useState, useEffect } from "react";
import { View, Pressable, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import ReviewCard from "./ReviewCard";
import EditReviewModal from "./EditReviewModal";
import { ICE, MAUVE } from "./Glass";

const REVIEWS_PREVIEW_COUNT = 3;

export default function ReviewSection({
  reviews = [],
  currentUserId,
  showAddButton,
  user,
  event,
  genericMode,
  onAddReview,
  onUpdateReview,
  onDeleteReview,
}) {
  const [localReviews, setLocalReviews] = useState(reviews || []);
  const [sortOption, setSortOption] = useState("newest");
  const [showModal, setShowModal] = useState(false);
  const [editingReview, setEditingReview] = useState(null);

  const navigation = useNavigation();
  const isSpanishCity = ["Madrid", "Barcelona", "Valencia"].includes(event.city);

  // Sync localReviews whenever parent reviews change
  useEffect(() => {
    setLocalReviews(reviews);
  }, [reviews]);

  const openModal = (review) => {
    setEditingReview(review);
    setShowModal(true);
  };

  const handleAddOrUpdateReview = (review) => {
    const exists = localReviews.some((r) => r._id === review._id);

    setLocalReviews((prev) => {
      if (exists) return prev.map((r) => (r._id === review._id ? review : r));
      return [review, ...prev]; // new review goes at the top
    });

    if (exists) {
      onUpdateReview && onUpdateReview(review);
    } else {
      onAddReview && onAddReview(review);
    }
    setShowModal(false);
  };

  const handleEditDelete = (deletedReview) => {
    setLocalReviews((prev) => prev.filter((r) => r._id !== deletedReview._id));
    onDeleteReview && onDeleteReview(deletedReview);
    setShowModal(false);
  };

  const sortedReviews = [...localReviews].sort((a, b) => {
    switch (sortOption) {
      case "newest": return new Date(b.created_at) - new Date(a.created_at);
      case "oldest": return new Date(a.created_at) - new Date(b.created_at);
      case "highest": return Number(b.rating) - Number(a.rating);
      case "lowest": return Number(a.rating) - Number(b.rating);
      default: return 0;
    }
  });

  const avgRating = localReviews.length
    ? localReviews.reduce((sum, r) => sum + r.rating, 0) / localReviews.length
    : 0;

  const filterOptions = [
    { key: "newest", label: isSpanishCity ? "Recientes" : "Newest" },
    { key: "oldest", label: isSpanishCity ? "Antiguas" : "Oldest" },
    { key: "highest", label: isSpanishCity ? "Mejor valoradas" : "Highest" },
    { key: "lowest", label: isSpanishCity ? "Peor valoradas" : "Lowest" },
  ];

  const viewAllLabel = isSpanishCity
    ? genericMode ? "Ver todas" : `Ver todas ${localReviews.length} reseñas`
    : genericMode ? "View all" : `View all ${localReviews.length} reviews`;

  return (
    <View style={styles.outerBox}>
      <View style={styles.header}>
        <Text style={styles.titleText}>
          {!genericMode
            ? isSpanishCity ? "Tus reseñas" : "Your Reviews"
            : isSpanishCity ? "Reseñas" : "Reviews"}
        </Text>
        <View style={styles.headerActions}>
          {localReviews.length > REVIEWS_PREVIEW_COUNT && (
            <Pressable
              hitSlop={8}
              style={({ pressed }) => (pressed ? styles.pressed : null)}
              onPress={() =>
                navigation.navigate("ReviewsScreen", {
                  reviews: localReviews,
                  currentUserId,
                  user,
                  city: event.city,
                  genericMode,
                  eventId: event.id,
                })
              }
            >
              <Text style={styles.viewAllText}>{viewAllLabel}</Text>
            </Pressable>
          )}
          {showAddButton && genericMode && (
            <Pressable
              onPress={() => openModal(null)}
              accessibilityLabel="Write a review"
              style={({ pressed }) => (pressed ? styles.pressed : null)}
            >
              <View style={styles.addButton}>
                <Ionicons name="create-outline" size={22} color={ICE} />
              </View>
            </Pressable>
          )}
        </View>
      </View>

      {genericMode && (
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

      {sortedReviews.slice(0, REVIEWS_PREVIEW_COUNT).map((r, index) => (
        <View key={r._id ? String(r._id) : `review-${index}`} style={styles.card}>
          <ReviewCard
            review={r}
            canEdit={r.user_id === currentUserId}
            onEdit={() => openModal(r)}
            onDelete={() => handleEditDelete(r)}
            isGeneric={genericMode}
          />
        </View>
      ))}

      <EditReviewModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        review={editingReview}
        user={user}
        eventId={event.id}
        city={event.city}
        eventName={event.title}
        onUpdate={handleAddOrUpdateReview}
        onDelete={handleEditDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  outerBox: { backgroundColor: "#f5f6f8", padding: 16, marginVertical: 15 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  headerActions: { flexDirection: "row", alignItems: "center" },
  titleText: { fontSize: 21, fontWeight: "400", color: MAUVE },
  viewAllText: {
    fontSize: 12,
    fontWeight: "500",
    color: ICE,
    textDecorationLine: "underline",
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginLeft: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  summaryBox: { backgroundColor: "#fff", borderRadius: 18, padding: 14, marginBottom: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  summaryText: { fontSize: 16, color: MAUVE },
  stars: { flexDirection: "row" },
  filtersRow: { flexDirection: "row", flexWrap: "wrap", marginBottom: 4 },
  chipWrap: { marginRight: 6, marginBottom: 6 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16 },
  chipSolid: { backgroundColor: "#fff" },
  chipText: { fontSize: 12, fontWeight: "500", color: MAUVE },
  chipActive: { backgroundColor: ICE },
  chipTextActive: { color: "#fff" },
  pressed: { opacity: 0.7 },
  card: { backgroundColor: "#fff", borderRadius: 18, padding: 10, marginBottom: 10 },
});