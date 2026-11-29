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
  const tmColor = variant === "cream" ? "#F8C324" : "#E94B35";

  const sizeClass =
    size === "sm"
      ? "h-8"
      : size === "lg"
        ? "h-14 sm:h-16"
        : "h-10 sm:h-11";

  const wrapperClass =
    variant === "sticker"
      ? "inline-flex items-center rounded-2xl border-2 border-floof-brown bg-floof-cream px-3 py-1.5 shadow-retro-sm"
      : "inline-flex items-center";

  return (
    <span className={`${wrapperClass} ${className}`}>
      <svg
        viewBox="0 0 210 74"
        className={`${sizeClass} w-auto select-none`}
        role="img"
        aria-label="FLOOF™ by Primova Foods"
      >
        <text
          x="10"
          y="46"
          fill={fill}
          fontFamily="'Shrikhand', 'Fraunces', Georgia, serif"
          fontSize="44"
          fontWeight="900"
          letterSpacing="-1.5"
        >
          floof
        </text>
        <text
          x="151"
          y="23"
          fill={tmColor}
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontSize="13"
          fontWeight="900"
        >
          ™
        </text>
        {/* Signature packaging swoosh underline */}
        <path
          d="M14 55 C 58 63, 112 63, 162 52"
          stroke={swooshFill}
          strokeWidth="6.5"
          strokeLinecap="round"
          fill="none"
        />
        {/* 3 playful rays */}
        <path
          d="M167 45 L178 39 M171 53 L184 52 M167 61 L178 65"
          stroke={swooshFill}
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
