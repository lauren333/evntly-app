import React, { useState, useEffect } from "react";
import {
  View,
  ScrollView,
  TextInput,
  Text,
  TouchableOpacity,
  Pressable,
  Modal,
  Platform,
  StatusBar,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Glass, ICE, WHITE, MAUVE, MAUVE_PLACEHOLDER } from "./Glass";

const API_URL = process.env.EXPO_PUBLIC_API_URL;

// Soft ice tint for panels, stronger ice for the primary button
const FIELD_TINT = "rgba(42,159,204,0.08)";
const SUBMIT_TINT = "rgba(42,159,204,0.9)";

export default function EditReviewModal({ visible, onClose, review, user, onUpdate, onDelete, eventId, city, eventName }) {
  const [nameInput, setNameInput] = useState(review?.username || user?.displayName || "");
  const [commentInput, setCommentInput] = useState(review?.comment || "");
  const [rating, setRating] = useState(review?.rating || 0);
  const [reviewTitle, setReviewTitle] = useState(review?.title || "");

  // Safe area insets (padded manually because SafeAreaView is unreliable inside Modal)
  const insets = useSafeAreaInsets();
  const topInset =
    insets.top > 0 ? insets.top : Platform.OS === "ios" ? 54 : StatusBar.currentHeight || 24;

  // Sync state whenever review changes or modal opens
  useEffect(() => {
    if (!visible) return;
    setNameInput(review?.username || user?.displayName || "");
    setCommentInput(review?.comment || "");
    setRating(review?.rating || 0);
    setReviewTitle(review?.title || "");
  }, [review, user, visible]);

  const handleSubmit = async () => {
    if (!user || !commentInput.trim()) {
      alert("Please write a review");
      return;
    }

    try {
      const idToken = await user.getIdToken();
      let res, data;

      if (review) {
        res = await fetch(`${API_URL}/reviews/${review._id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
          body: JSON.stringify({
            comment: commentInput,
            rating,
            username: nameInput,
            title: reviewTitle,
          }),
        });
        data = await res.json();

        if (data.review && onUpdate) {
          onUpdate(data.review);
        }
      } else {
        res = await fetch(`${API_URL}/reviews`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
          body: JSON.stringify({
            event_id: eventId,
            comment: commentInput,
            rating,
            username: nameInput,
            title: reviewTitle,
            city,
            event_name: eventName,
          }),
        });
        data = await res.json();

        if (data.review && onUpdate) {
          onUpdate({
            ...data.review,
            _id: data.review._id || data.review.id,
            created_at: data.review.created_at || new Date().toISOString(),
          });
        }
      }

      onClose();
    } catch (err) {
      console.error("Error submitting review:", err);
    }
  };

  const handleDelete = async () => {
    if (!user || !review) return;
    try {
      const idToken = await user.getIdToken();
      const res = await fetch(`${API_URL}/reviews/${review._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = await res.json();
      if (data.message && onDelete) onDelete(review);
      onClose();
    } catch (err) {
      console.error("Error deleting review:", err);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Pale icy backdrop */}
        <LinearGradient
          colors={["#dff1f9", "#f2f9fc", "#ffffff"]}
          locations={[0, 0.45, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        <View style={[styles.safeArea, { paddingTop: topInset, paddingBottom: insets.bottom }]}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            <View style={styles.header}>
              <Text style={styles.headerText}>{review ? "Edit review" : "Add review"}</Text>
              <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityLabel="Close">
                <Ionicons name="close" size={24} color={MAUVE} />
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionLabel}>Details</Text>
            <Glass tint={FIELD_TINT} style={styles.panel}>
              <TextInput
                placeholder="Review title"
                placeholderTextColor={MAUVE_PLACEHOLDER}
                value={reviewTitle}
                onChangeText={setReviewTitle}
                style={styles.input}
              />
              <View style={styles.divider} />
              <TextInput
                placeholder="Your name"
                placeholderTextColor={MAUVE_PLACEHOLDER}
                value={nameInput}
                onChangeText={setNameInput}
                style={styles.input}
              />
            </Glass>

            <Text style={styles.sectionLabel}>Rating</Text>
            <Glass tint={FIELD_TINT} style={[styles.panel, styles.ratingPanel]}>
              <Text style={styles.ratingText}>{rating ? `${rating} of 5` : "Tap to rate"}</Text>
              <View style={styles.starsRow}>
                {Array.from({ length: 5 }, (_, i) => (
                  <TouchableOpacity key={i} onPress={() => setRating(i + 1)} hitSlop={4}>
                    <Ionicons
                      name={i < rating ? "star" : "star-outline"}
                      size={24}
                      color={ICE}
                      style={{ marginLeft: 6 }}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </Glass>

            <Text style={styles.sectionLabel}>Your review</Text>
            <Glass tint={FIELD_TINT} style={styles.panel}>
              <TextInput
                placeholder="Write your review..."
                placeholderTextColor={MAUVE_PLACEHOLDER}
                value={commentInput}
                onChangeText={setCommentInput}
                multiline
                style={[styles.input, styles.commentInput]}
              />
            </Glass>

            <Pressable
              onPress={handleSubmit}
              style={({ pressed }) => [styles.submitWrap, pressed && { opacity: 0.85 }]}
            >
              <Glass interactive tint={SUBMIT_TINT} style={styles.submitButton}>
                <Text style={styles.submitText}>Submit</Text>
              </Glass>
            </Pressable>

            {review && (
              <Pressable
                onPress={handleDelete}
                style={({ pressed }) => [styles.deleteWrap, pressed && { opacity: 0.85 }]}
              >
                <Glass interactive tint={FIELD_TINT} style={styles.deleteButton}>
                  <Ionicons name="trash-outline" size={18} color={MAUVE} />
                  <Text style={styles.deleteButtonText}>Delete review</Text>
                </Glass>
              </Pressable>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  scroll: { paddingHorizontal: 22, paddingTop: 12, paddingBottom: 40 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  headerText: {
    fontSize: 26,
    fontWeight: "400",
    letterSpacing: 0.3,
    color: MAUVE,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "500",
    letterSpacing: 1.4,
    textTransform: "uppercase",
    color: MAUVE,
    opacity: 0.55,
    marginTop: 22,
    marginBottom: 8,
    marginLeft: 4,
  },
  panel: {
    width: "100%",
    borderRadius: 18,
  },
  input: {
    height: 52,
    paddingHorizontal: 18,
    fontSize: 16,
    fontWeight: "400",
    color: MAUVE,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(74,68,83,0.14)",
    marginHorizontal: 18,
  },
  ratingPanel: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    height: 52,
  },
  ratingText: { fontSize: 16, fontWeight: "400", color: MAUVE },
  starsRow: { flexDirection: "row", alignItems: "center" },
  commentInput: {
    height: 140,
    paddingTop: 16,
    textAlignVertical: "top",
  },
  submitWrap: { width: "100%", marginTop: 28 },
  submitButton: {
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  submitText: {
    fontSize: 16,
    fontWeight: "500",
    letterSpacing: 0.5,
    color: WHITE,
  },
  deleteWrap: { width: "100%", marginTop: 12 },
  deleteButton: {
    height: 52,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: "400",
    letterSpacing: 0.5,
    color: WHITE === undefined ? MAUVE : MAUVE,
    marginLeft: 8,
  },
});