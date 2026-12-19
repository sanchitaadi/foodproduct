"use client";

import React from "react";

interface FloofLogoProps {
  variant?: "plum" | "cream" | "sticker";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function FloofLogo({ variant = "plum", size = "md", className = "" }: FloofLogoProps) {
  const fill = variant === "cream" ? "#FFF1D2" : "#4E1234";
  const swooshFill = "#F8C324";
  const foodsBg = variant === "cream" ? "#F8C324" : "#4E1234";
  const foodsText = variant === "cream" ? "#38241E" : "#FFF1D2";
  const accentStar = variant === "cream" ? "#F8C324" : "#E94B35";

  const sizeClass =
    size === "sm"
      ? "h-8"
      : size === "lg"
        ? "h-14 sm:h-16"
        : "h-9 sm:h-10";

  const wrapperClass =
    variant === "sticker"
      ? "inline-flex items-center rounded-2xl border-2 border-floof-brown bg-floof-cream px-3 py-1.5 shadow-retro-sm"
      : "inline-flex items-center";

  return (
    <span className={`${wrapperClass} ${className}`}>
      <svg
        viewBox="0 0 246 74"
        className={`${sizeClass} w-auto select-none`}
        role="img"
        aria-label="Primova Foods"
      >
        <text
          x="4"
          y="42"
          fill={fill}
          fontFamily="'Shrikhand', 'Fraunces', Georgia, serif"
          fontSize="40"
          fontWeight="900"
          letterSpacing="-1"
        >
          Primova
        </text>
        <text
          x="225"
          y="20"
          fill={accentStar}
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontSize="13"
          fontWeight="900"
        >
          ★
        </text>
        {/* Signature golden retro swoosh */}
        <path
          d="M6 50 C 64 58, 150 58, 218 47"
          stroke={swooshFill}
          strokeWidth="5.8"
          strokeLinecap="round"
          fill="none"
        />
        {/* 3 playful rays */}
        <path
          d="M224 41 L234 36 M227 48 L240 47 M224 55 L234 59"
          stroke={swooshFill}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        {/* Crisp FOODS ribbon tag */}
        <rect
          x="134"
          y="53"
          width="72"
          height="18"
          rx="9"
          fill={foodsBg}
          stroke="#38241E"
          strokeWidth="2"
        />
        <text
          x="170"
          y="65.5"
          textAnchor="middle"
          fill={foodsText}
          fontFamily="'Space Mono', monospace"
          fontSize="10.5"
          fontWeight="900"
          letterSpacing="2"
        >
          FOODS
        </text>
      </svg>
    </span>
  );
}
