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
      ? "h-9"
      : size === "lg"
        ? "h-16 sm:h-20"
        : "h-11 sm:h-12 xl:h-14";

  const wrapperClass =
    variant === "sticker"
      ? "inline-flex items-center rounded-2xl border-2 border-floof-brown bg-floof-cream px-3 py-1.5 shadow-retro-sm"
      : "inline-flex items-center";

  return (
    <span className={`${wrapperClass} ${className}`}>
      <svg
        viewBox="0 0 254 72"
        className={`${sizeClass} w-auto select-none`}
        role="img"
        aria-label="PRIMOVA FOODS"
      >
        <text
          x="3"
          y="40"
          fill={fill}
          fontFamily="'Shrikhand', 'Fraunces', Georgia, serif"
          fontSize="35"
          fontWeight="900"
          letterSpacing="0.4"
        >
          PRIMOVA
        </text>
        <text
          x="232"
          y="19"
          fill={accentStar}
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontSize="14"
          fontWeight="900"
        >
          ★
        </text>
        {/* Signature golden retro swoosh */}
        <path
          d="M5 49 C 68 57, 158 57, 226 46"
          stroke={swooshFill}
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />
        {/* 3 playful rays */}
        <path
          d="M232 40 L243 35 M235 47 L249 46 M232 54 L243 58"
          stroke={swooshFill}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Crisp FOODS ribbon tag */}
        <rect
          x="140"
          y="51"
          width="78"
          height="19"
          rx="9.5"
          fill={foodsBg}
          stroke="#38241E"
          strokeWidth="2"
        />
        <text
          x="179"
          y="64"
          textAnchor="middle"
          fill={foodsText}
          fontFamily="'Space Mono', monospace"
          fontSize="11.5"
          fontWeight="900"
          letterSpacing="2"
        >
          FOODS
        </text>
      </svg>
    </span>
  );
}
