import { useEffect, useRef } from "react";
import * as THREE from 'three';
import { motion, useScroll, useTransform, useMotionValueEvent } from 'framer-motion';

export default function CrystalSphereBackground() {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const viewportHeightRef = useRef(typeof window !== "undefined" ? window.innerHeight : 900);
  const isCanvasActiveRef = useRef(true);
  const resumeLoopRef = useRef(null);

  const { scrollY } = useScroll();
  const opacity = useTransform(scrollY, (latest) => {
    const vh = viewportHeightRef.current || 900;
    const start = vh * 1.8;
    const end = vh * 2.8;
    if (latest <= start) return 1;
    if (latest >= end) return 0;
    return 1 - (latest - start) / (end - start);
  });
  const y = useTransform(scrollY, (latest) => {
    const vh = viewportHeightRef.current || 900;
    const start = vh * 1.8;
    const end = vh * 2.8;
    if (latest <= start) return 0;
    if (latest >= end) return -100;
    return -100 * ((latest - start) / (end - start));
  });
  const filter = useTransform(scrollY, (latest) => {
    const vh = viewportHeightRef.current || 900;
    const start = vh * 1.8;
    const end = vh * 2.8;
    if (latest <= start) return "none";
    if (latest >= end) return "blur(10px)";
    const blur = 10 * ((latest - start) / (end - start));
    return blur < 0.1 ? "none" : `blur(${blur.toFixed(1)}px)`;
  });
  const visibility = useTransform(opacity, (val) => (val <= 0.005 ? "hidden" : "visible"));

  useMotionValueEvent(scrollY, "change", (latest) => {
    const vh = viewportHeightRef.current || 900;
    const shouldBeActive = latest < vh * 2.85;
    if (shouldBeActive !== isCanvasActiveRef.current) {
      isCanvasActiveRef.current = shouldBeActive;
      if (shouldBeActive && resumeLoopRef.current) {
        resumeLoopRef.current();
      }
    }
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: 'default',
    });

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    // Create particles in a Fibonacci sphere formation
    const particleCount = 3000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const indices = new Float32Array(particleCount);
    const radius = 25;

    for (let i = 0; i < particleCount; i++) {
      const phi = Math.acos(-1 + (2 * i) / particleCount);
      const theta = Math.sqrt(particleCount * Math.PI) * phi;

      positions[i * 3] = radius * Math.cos(theta) * Math.sin(phi);
      positions[i * 3 + 1] = radius * Math.sin(theta) * Math.sin(phi);
      positions[i * 3 + 2] = radius * Math.cos(phi);
      indices[i] = i;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aIndex', new THREE.BufferAttribute(indices, 1));

    const timeUniform = { value: 0 };

    // Offload per-particle breathing animation to the GPU vertex shader (0 CPU loop / 0 buffer re-uploads)
    const material = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.2,
      transparent: true,
      opacity: 0.6,
      sizeAttenuation: true,
    });

    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = timeUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           attribute float aIndex;
           uniform float uTime;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float breathNoise = sin(uTime * 0.5 + aIndex * 0.1) * 0.3;
           transformed += normalize(position) * breathNoise;`
        );
    };

    const particles = new THREE.Points(geometry, material);
    particles.scale.set(0, 0, 0);
    scene.add(particles);

    camera.position.z = 50;

    let isMounted = true;
    let animationId = null;
    let currentScale = 0;
    const targetScale = 1;
    let accumulatedTime = 0;
    let lastTimestamp = performance.now();
    let lastRenderTimestamp = 0;
    const minFrameInterval = 1000 / 60; // Smooth 60fps cap on 120Hz ProMotion screens

    const animate = (now) => {
      if (!isMounted || document.hidden || !isCanvasActiveRef.current) {
        animationId = null;
        return;
      }

      animationId = requestAnimationFrame(animate);

      if (now - lastRenderTimestamp < minFrameInterval) {
        return;
      }

      const deltaSec = Math.min((now - lastTimestamp) / 1000, 0.1);
      lastTimestamp = now;
      lastRenderTimestamp = now;
      accumulatedTime += deltaSec;
      timeUniform.value = accumulatedTime;

      // Entry scale animation
      if (currentScale < 0.999) {
        currentScale += (targetScale - currentScale) * Math.min(1, deltaSec * 1.2);
        particles.scale.set(currentScale, currentScale, currentScale);
      } else if (currentScale !== 1) {
        currentScale = 1;
        particles.scale.set(1, 1, 1);
      }

      // Gentle constant rotation
      particles.rotation.y = accumulatedTime * 0.05;
      particles.rotation.x = Math.sin(accumulatedTime * 0.2) * 0.1;

      renderer.render(scene, camera);
    };

    const startAnimation = () => {
      if (!isMounted || animationId !== null || document.hidden || !isCanvasActiveRef.current) return;
      lastTimestamp = performance.now();
      animationId = requestAnimationFrame(animate);
    };

    resumeLoopRef.current = startAnimation;
    isCanvasActiveRef.current = window.scrollY < window.innerHeight * 2.85;
    startAnimation();

    const handleResize = () => {
      viewportHeightRef.current = window.innerHeight;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      isCanvasActiveRef.current = window.scrollY < window.innerHeight * 2.85;
      if (isCanvasActiveRef.current) startAnimation();
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && isCanvasActiveRef.current) {
        startAnimation();
      }
    };

    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isMounted = false;
      resumeLoopRef.current = null;
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (animationId !== null) cancelAnimationFrame(animationId);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <section
      id="home"
      ref={containerRef}
      aria-label="Hero — Full Stack Developer"
      className="relative w-full h-screen overflow-hidden"
    >
      {/* Three.js Canvas Background - Fixed & Scroll Driven (paused automatically offscreen) */}
      <motion.div
        className="fixed inset-0 w-full h-full z-0 pointer-events-none"
        style={{
          opacity,
          y,
          filter,
          visibility,
          background: 'radial-gradient(circle at center, #1a1a1a 0%, #000000 100%)',
        }}
      >
        <canvas
          ref={canvasRef}
          className="w-full h-full"
          aria-hidden="true"
        />
        {/* Vignette overlay attached to background */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at center, transparent 0%, transparent 50%, rgba(0,0,0,0.4) 100%)',
          }}
        />
      </motion.div>

      <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
        <div className="max-w-4xl w-full px-8 mb-24 pointer-events-auto">
          <div className="flex flex-col items-start">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 1, delay: 0.5, ease: [0.25, 0.1, 0.25, 1.0] }}
              className="flex items-center gap-4 mb-8"
            >
              <div className="w-16 h-[2px] bg-white/30" />
              <span className="text-sm font-mono text-white/60 uppercase tracking-[0.3em]">Anil Sai Nunna</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.7, ease: [0.25, 0.1, 0.25, 1.0] }}
              className="text-5xl sm:text-7xl md:text-9xl font-black tracking-tighter mb-6 md:mb-8 text-white mix-blend-overlay opacity-90"
            >
              FULL STACK<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-white/50">DEVELOPER.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.9, ease: [0.25, 0.1, 0.25, 1.0] }}
              className="text-lg sm:text-xl md:text-2xl text-white/70 leading-relaxed font-light max-w-2xl bg-black/20 backdrop-blur-sm p-4 md:p-6 rounded-2xl border border-white/5 inline-block"
            >
              Solving complex problems with a modern tech stack. I focus on <span className="text-white font-medium">performance</span>, <span className="text-white font-medium">scalability</span>, and <span className="text-white font-medium">premium user experience</span>.
            </motion.p>
          </div>
        </div>
      </div>
    </section>
  );
}
