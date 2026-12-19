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
      ? "h-8 sm:h-9"
      : size === "lg"
        ? "h-14 sm:h-16"
        : "h-10 sm:h-12";

  const wrapperClass =
    variant === "sticker"
      ? "inline-flex items-center rounded-2xl border-2 border-floof-brown bg-floof-cream px-3 py-1.5 shadow-retro-sm"
      : "inline-flex items-center";

  return (
    <span className={`${wrapperClass} ${className}`}>
      <svg
        viewBox="0 0 280 78"
        className={`${sizeClass} w-auto select-none`}
        role="img"
        aria-label="Primova Foods"
      >
        <text
          x="10"
          y="44"
          fill={fill}
          fontFamily="'Shrikhand', 'Fraunces', Georgia, serif"
          fontSize="41"
          fontWeight="900"
          letterSpacing="-0.8"
        >
          Primova
        </text>
        <text
          x="244"
          y="22"
          fill={accentStar}
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontSize="14"
          fontWeight="900"
        >
          ★
        </text>
        {/* Signature golden retro swoosh */}
        <path
          d="M12 52 C 74 60, 165 60, 238 49"
          stroke={swooshFill}
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />
        {/* 3 playful rays */}
        <path
          d="M244 43 L255 37 M247 50 L261 49 M244 58 L255 62"
          stroke={swooshFill}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        {/* Crisp FOODS ribbon tag */}
        <rect
          x="150"
          y="55"
          width="74"
          height="19"
          rx="9.5"
          fill={foodsBg}
          stroke="#38241E"
          strokeWidth="2"
        />
        <text
          x="187"
          y="68"
          textAnchor="middle"
          fill={foodsText}
          fontFamily="'Space Mono', monospace"
          fontSize="11"
          fontWeight="900"
          letterSpacing="2.2"
        >
          FOODS
        </text>
      </svg>
    </span>
  );
}
