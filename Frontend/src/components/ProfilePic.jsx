import React from "react";

const ProfilePic = ({ name, size = "w-10 h-10", textSize = "text-base" }) => {
  const safeName = name && typeof name === "string" ? name.trim() : "";
  const firstLetter = safeName.length > 0 ? safeName.charAt(0).toUpperCase() : "?";

  // Harmonized KeySutra heritage avatar palette
  const paletteStyles = [
    { bg: "#8E3214", text: "#FAF6F1" }, // Terracotta
    { bg: "#397F78", text: "#FAF6F1" }, // Muted Teal
    { bg: "#A94B20", text: "#FAF6F1" }, // Burnt Sienna
    { bg: "#5B3B2B", text: "#F5DCC3" }, // Deep Earth
    { bg: "#B86234", text: "#FAF6F1" }, // Warm Copper
    { bg: "#2E6F5E", text: "#FAF6F1" }, // Sage Teal
  ];
  const colorIndex = firstLetter.charCodeAt(0) % paletteStyles.length;
  const chosen = paletteStyles[colorIndex];

  return (
    <div
      title={safeName || "Team Member"}
      style={{ backgroundColor: chosen.bg, color: chosen.text }}
      className={`${size} font-semibold rounded-full flex items-center justify-center select-none shadow-ks-xs flex-shrink-0 border border-white/20`}
    >
      <span className={textSize}>{firstLetter}</span>
    </div>
  );
};

export default ProfilePic;
