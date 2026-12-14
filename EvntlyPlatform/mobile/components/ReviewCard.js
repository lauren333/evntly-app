import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function ReviewCard({ review, canEdit = false, onEdit, onDelete, isEditing, isGeneric = false }) {
  const isSpanishCity = ["Madrid", "Barcelona", "Valencia"].includes(review.city);

  return (
    <View style={styles.card}>
      {canEdit && !isEditing && (
        <TouchableOpacity style={styles.editButton} onPress={() => onEdit(review)}>
          <Text style={styles.editText}>Edit</Text>
        </TouchableOpacity>
      )}

      {/* Event name bubble (profile only) */}
      {!isGeneric && !!review.event_name && (
        <View style={styles.badge}>
          <Ionicons name="star-outline" size={14} color="#0492c2" />
          <Text style={styles.badgeText}>{review.event_name}</Text>
        </View>
      )}

      {/* Title + stars */}
      <View style={styles.titleRow}>
        <Text style={styles.title}>{review.title}</Text>
        <View style={styles.starsRow}>
          {Array.from({ length: 5 }, (_, i) => (
            <Ionicons
              key={i}
              name={i < review.rating ? "star" : "star-outline"}
              size={16}
              color="black"
              style={{ marginRight: 2 }}
            />
          ))}
        </View>
      </View>

      <Text style={styles.comment}>{review.comment}</Text>

      {/* Date + city or username */}
      <View style={styles.userDateRow}>
        <Text style={styles.date}>{new Date(review.created_at).toLocaleDateString()}</Text>
        {isGeneric ? (
          <Text style={styles.username}>
            {review.username || (isSpanishCity ? "Anónimo" : "Anonymous")}
          </Text>
        ) : (
          !!review.city && (
            <View style={styles.cityRow}>
              <Ionicons name="location-outline" size={14} color="#555" />
              <Text style={[styles.username, { marginLeft: 3 }]}>{review.city}</Text>
            </View>
          )
        )}
      </View>

      {!isGeneric && isEditing && canEdit && (
        <TouchableOpacity onPress={() => onDelete(review)} style={{ marginTop: 4 }}>
          <Text style={styles.deleteText}>Delete Review</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#fff", padding: 5, borderRadius: 8 },
  editButton: { alignSelf: "flex-end", marginBottom: 4 },
  editText: { fontSize: 12, color: "#0492c2", fontWeight: "300" },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    maxWidth: "100%", // never wider than the card
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    marginBottom: 8,
    backgroundColor: "rgba(4, 146, 194, 0.12)", // soft, see-through blue
    borderWidth: 1, // swap for StyleSheet.hairlineWidth for even thinner
    borderColor: "rgba(4, 146, 194, 0.45)", // same blue, much more opaque
  },
  badgeText: {
    flexShrink: 1, // long titles wrap inside the bubble
    fontSize: 12,
    fontWeight: "500",
    color: "#0492c2",
    marginLeft: 4,
  },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  title: { flex: 1, fontSize: 15, fontWeight: "500", color: "#222" },
  starsRow: { flexDirection: "row", marginLeft: 8 },
  comment: { fontSize: 14, fontWeight: "300", color: "#333", marginTop: 5 },
  userDateRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 3 },
  cityRow: { flexDirection: "row", alignItems: "center" },
  username: { fontWeight: "300", fontSize: 12, color: "#555" },
  date: { fontWeight: "300", fontSize: 12, color: "#666" },
  deleteText: { fontSize: 13, color: "red", fontWeight: "300" },
});