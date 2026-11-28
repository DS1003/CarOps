"use client";

import React, { useEffect, useRef, useState } from "react";
import {
    motion,
    AnimatePresence,
    useInView,
    useMotionValue,
    useSpring,
    useTransform,
} from "framer-motion";

/* ───────────────────── 1. REACT BITS: ROTATING TEXT LOOP ───────────────────── */
interface RotatingTextProps {
    texts: string[];
    interval?: number;
    className?: string;
}

export function RotatingText({
    texts,
    interval = 2800,
    className = "",
}: RotatingTextProps) {
    const [index, setIndex] = useState(0);

    useEffect(() => {
        const id = setInterval(() => {
            setIndex((prev) => (prev + 1) % texts.length);
        }, interval);
        return () => clearInterval(id);
    }, [texts.length, interval]);

    return (
        <span className={`inline-flex overflow-hidden align-bottom ${className}`}>
            <AnimatePresence mode="wait">
                <motion.span
                    key={texts[index]}
                    initial={{ y: "100%", opacity: 0, filter: "blur(6px)" }}
                    animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
                    exit={{ y: "-100%", opacity: 0, filter: "blur(6px)" }}
                    transition={{
                        type: "spring",
                        stiffness: 260,
                        damping: 24,
                    }}
                    className="inline-block"
                >
                    {texts[index]}
                </motion.span>
            </AnimatePresence>
        </span>
    );
}

/* ───────────────────── 2. REACT BITS: BLUR TEXT REVEAL ───────────────────── */
interface BlurTextProps {
    text: string;
    className?: string;
    delay?: number;
}

export function BlurText({ text, className = "", delay = 0 }: BlurTextProps) {
    const words = text.split(" ");
    const ref = useRef<HTMLSpanElement>(null);
    const isInView = useInView(ref, { once: true, margin: "-40px" });

    return (
        <span ref={ref} className={`inline-flex flex-wrap gap-x-[0.28em] ${className}`}>
            {words.map((word, idx) => (
                <motion.span
                    key={`${word}-${idx}`}
                    initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
                    animate={
                        isInView
                            ? { opacity: 1, y: 0, filter: "blur(0px)" }
                            : { opacity: 0, y: 14, filter: "blur(8px)" }
                    }
                    transition={{
                        duration: 0.45,
                        delay: delay + idx * 0.055,
                        ease: [0.22, 1, 0.36, 1],
                    }}
                    className="inline-block"
                >
                    {word}
                </motion.span>
            ))}
        </span>
    );
}

/* ───────────────────── 3. REACT BITS: COUNT UP ───────────────────── */
interface CountUpProps {
    to: number;
    suffix?: string;
    prefix?: string;
    separator?: string;
    duration?: number;
    className?: string;
}

export function CountUp({
    to,
    suffix = "",
    prefix = "",
    separator = " ",
    duration = 1.6,
    className = "",
}: CountUpProps) {
    const ref = useRef<HTMLSpanElement>(null);
    const isInView = useInView(ref, { once: true, margin: "-20px" });
    const motionVal = useMotionValue(0);
    const springVal = useSpring(motionVal, {
        duration: duration * 1000,
        bounce: 0,
    });
    const display = useTransform(springVal, (latest) => {
        const rounded = Math.round(latest);
        const formatted = separator
            ? rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, separator)
            : rounded.toString();
        return `${prefix}${formatted}${suffix}`;
    });

    const [text, setText] = useState(`${prefix}0${suffix}`);

    useEffect(() => {
        if (isInView) {
            motionVal.set(to);
        }
    }, [isInView, motionVal, to]);

    useEffect(() => {
        const unsub = display.on("change", (v) => setText(v));
        return () => unsub();
    }, [display]);

    return (
        <span ref={ref} className={className}>
            {text}
        </span>
    );
}

/* ───────────────────── 4. REACT BITS: SPOTLIGHT CARD ───────────────────── */
interface SpotlightCardProps {
    children: React.ReactNode;
    className?: string;
    spotlightColor?: string;
}

export function SpotlightCard({
    children,
    className = "",
    spotlightColor = "rgba(227, 27, 35, 0.12)",
}: SpotlightCardProps) {
    const divRef = useRef<HTMLDivElement>(null);
    const [pos, setPos] = useState({ x: 0, y: 0 });
    const [opacity, setOpacity] = useState(0);

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!divRef.current) return;
        const rect = divRef.current.getBoundingClientRect();
        setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    };

    return (
        <motion.div
            ref={divRef}
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setOpacity(1)}
            onMouseLeave={() => setOpacity(0)}
            whileHover={{ y: -4 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
            className={`relative overflow-hidden ${className}`}
        >
            <div
                className="pointer-events-none absolute -inset-px transition-opacity duration-300"
                style={{
                    opacity,
                    background: `radial-gradient(420px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 60%)`,
                }}
            />
            {children}
        </motion.div>
    );
}

/* ───────────────────── 5. REACT BITS: INFINITE TEXT / LOGO LOOP ───────────────────── */
interface MarqueeLoopProps {
    items?: string[];
    customItems?: React.ReactNode[];
    speed?: number;
    reverse?: boolean;
    className?: string;
    itemClassName?: string;
    separator?: string;
    showSeparator?: boolean;
}

export function MarqueeLoop({
    items = [],
    customItems,
    speed = 26,
    reverse = false,
    className = "",
    itemClassName = "",
    separator = "•",
    showSeparator = true,
}: MarqueeLoopProps) {
    const nodes = customItems
        ? customItems
        : items.map((item, idx) => (
              <span key={`${item}-${idx}`} className={itemClassName}>
                  {item}
              </span>
          ));
    const track = [...nodes, ...nodes, ...nodes];

    return (
        <div className={`relative w-full overflow-hidden select-none ${className}`}>
            <motion.div
                className="flex w-max items-center gap-6 sm:gap-8"
                animate={{
                    x: reverse ? ["-33.333%", "0%"] : ["0%", "-33.333%"],
                }}
                transition={{
                    repeat: Infinity,
                    ease: "linear",
                    duration: speed,
                }}
            >
                {track.map((node, idx) => (
                    <div key={idx} className="flex items-center gap-6 sm:gap-8 shrink-0">
                        {node}
                        {showSeparator && (
                            <span className="text-primary/70 text-xs font-black">{separator}</span>
                        )}
                    </div>
                ))}
            </motion.div>
        </div>
    );
}

/* ───────────────────── 6. FRAMER MOTION: REVEAL ON SCROLL ───────────────────── */
interface FadeInProps {
    children: React.ReactNode;
    delay?: number;
    direction?: "up" | "down" | "left" | "right" | "none";
    className?: string;
}

export function FadeIn({
    children,
    delay = 0,
    direction = "up",
    className = "",
}: FadeInProps) {
    const offsets = {
        up: { y: 24, x: 0 },
        down: { y: -24, x: 0 },
        left: { x: 24, y: 0 },
        right: { x: -24, y: 0 },
        none: { x: 0, y: 0 },
    };

    return (
        <motion.div
            initial={{ opacity: 0, ...offsets[direction] }}
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{
                duration: 0.55,
                delay,
                ease: [0.22, 1, 0.36, 1],
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
}
