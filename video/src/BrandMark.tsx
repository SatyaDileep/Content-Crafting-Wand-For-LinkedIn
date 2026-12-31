import React from "react";

export const BrandMark: React.FC<{ size?: number }> = ({ size = 56 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ flexShrink: 0, display: "block" }}
  >
    <rect width="28" height="28" rx="7" fill="#0A66C2" />
    <path
      d="M7.5 20.5L17.2 10.8"
      stroke="white"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <path
      d="M17.2 10.8L19.4 8.6"
      stroke="white"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <circle cx="20.4" cy="7.6" r="1.25" fill="white" />
    <path
      d="M13.5 6.8L13.9 8.1L15.2 8.5L13.9 8.9L13.5 10.2L13.1 8.9L11.8 8.5L13.1 8.1L13.5 6.8Z"
      fill="white"
      fillOpacity="0.92"
    />
    <circle cx="21.2" cy="12.8" r="0.9" fill="white" fillOpacity="0.82" />
    <circle cx="15.8" cy="16.4" r="0.7" fill="white" fillOpacity="0.6" />
  </svg>
);
