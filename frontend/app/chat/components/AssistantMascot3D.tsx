"use client";
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { AppTheme } from '../types/chat';

interface AssistantMascot3DProps {
  size?: 'sm' | 'md' | 'lg';
  mood?: 'wave' | 'guide' | 'idle';
  theme?: AppTheme;
  className?: string;
}

const SIZE_MAP = {
  sm: { width: 64, height: 74 },
  md: { width: 92, height: 106 },
  lg: { width: 136, height: 156 },
};

/**
 * Real Three.js WebGL Cute Baby-Genie Assistant Mascot:
 * - 'default' theme: Smooth pearly-white body with sky-blue accents & glowing tech specs
 * - 'minecraft' theme: Blocky voxel baby-genie with diamond/emerald palette & pixel tech specs
 */
export default function AssistantMascot3D({
  size = 'md',
  mood = 'wave',
  theme = 'default',
  className = '',
}: AssistantMascot3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const dims = SIZE_MAP[size];

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: theme !== 'minecraft', alpha: true });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(dims.width, dims.height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, dims.width / dims.height, 0.1, 100);
    camera.position.set(0, 0.1, 4.4);

    const isMc = theme === 'minecraft';

    // Lighting
    const ambient = new THREE.AmbientLight(isMc ? 0xffffff : 0xf0f9ff, isMc ? 1.45 : 1.55);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, isMc ? 1.9 : 2.1);
    keyLight.position.set(2.5, 3.5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(isMc ? 0x55ffff : 0x38bdf8, 2.2, 12);
    rimLight.position.set(-2.5, 1.5, 2.2);
    scene.add(rimLight);

    // Materials per theme — single clean color body in default (only blue tech specs stand out)
    const shellMat = new THREE.MeshStandardMaterial({
      color: isMc ? 0x544f47 : 0xf8fafc, // Minecraft stone vs uniform crisp white
      roughness: isMc ? 0.8 : 0.24,
      metalness: isMc ? 0.08 : 0.06,
    });
    const darkVisorMat = new THREE.MeshStandardMaterial({
      color: isMc ? 0x171512 : 0xf8fafc, // Uniform single color face in default
      roughness: isMc ? 0.7 : 0.24,
      metalness: isMc ? 0.1 : 0.06,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: isMc ? 0x55ff55 : 0xf8fafc, // Uniform white in default; emerald in Minecraft
      emissive: isMc ? 0x22c55e : 0xe2e8f0,
      emissiveIntensity: isMc ? 0.45 : 0.08,
      roughness: isMc ? 0.6 : 0.24,
      metalness: isMc ? 0.2 : 0.06,
    });
    const genieWispMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc, // Same crisp white tail
      emissive: 0xe2e8f0,
      emissiveIntensity: 0.12,
      transparent: true,
      opacity: isMc ? 0.95 : 0.96,
      roughness: isMc ? 0.5 : 0.22,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: isMc ? 0x9e9587 : 0xf8fafc,
      roughness: isMc ? 0.65 : 0.24,
      metalness: isMc ? 0.2 : 0.06,
    });
    const specsFrameMat = new THREE.MeshStandardMaterial({
      color: isMc ? 0x55ffff : 0x2563eb,
      emissive: isMc ? 0x06b6d4 : 0x1d4ed8,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.5,
    });
    const specsLensMat = new THREE.MeshPhysicalMaterial({
      color: isMc ? 0x55ffff : 0x38bdf8,
      emissive: isMc ? 0x06b6d4 : 0x0284c7,
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: isMc ? 0.6 : 0.48,
      roughness: isMc ? 0.3 : 0.06,
      metalness: 0.14,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: isMc ? 0x55ff55 : 0x0f172a, // Crisp subtle dark eyes/smile behind blue specs
      emissive: isMc ? 0x55ff55 : 0x0f172a,
      emissiveIntensity: isMc ? 0.95 : 0.05,
      roughness: 0.2,
    });

    // Root Mascot Group
    const mascot = new THREE.Group();
    scene.add(mascot);

    // --- HEAD GROUP ---
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.56, 0);
    mascot.add(headGroup);

    const headGeo = isMc
      ? new THREE.BoxGeometry(1.36, 1.12, 1.12)
      : new THREE.SphereGeometry(0.68, 32, 28);
    const headMesh = new THREE.Mesh(headGeo, shellMat);
    if (!isMc) {
      headMesh.scale.set(1.14, 0.95, 0.96);
    } else {
      const headEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(headGeo),
        new THREE.LineBasicMaterial({ color: 0x100e0c })
      );
      headMesh.add(headEdges);
    }
    headGroup.add(headMesh);

    const faceGeo = isMc
      ? new THREE.BoxGeometry(1.06, 0.76, 0.12)
      : new THREE.SphereGeometry(0.56, 28, 24);
    const facePlate = new THREE.Mesh(faceGeo, darkVisorMat);
    if (isMc) {
      facePlate.position.set(0, -0.02, 0.54);
    } else {
      facePlate.scale.set(1.06, 0.8, 0.45);
      facePlate.position.set(0, -0.02, 0.42);
    }
    headGroup.add(facePlate);

    // Ear Pods
    const earGeo = isMc
      ? new THREE.BoxGeometry(0.16, 0.22, 0.22)
      : new THREE.CylinderGeometry(0.1, 0.1, 0.15, 16);
    const leftEar = new THREE.Mesh(earGeo, accentMat);
    if (!isMc) leftEar.rotation.z = Math.PI / 2;
    leftEar.position.set(-0.77, 0, 0);
    headGroup.add(leftEar);

    const rightEar = new THREE.Mesh(earGeo, accentMat);
    if (!isMc) rightEar.rotation.z = Math.PI / 2;
    rightEar.position.set(0.77, 0, 0);
    headGroup.add(rightEar);

    // Antenna
    const antStem = new THREE.Mesh(
      isMc ? new THREE.BoxGeometry(0.08, 0.24, 0.08) : new THREE.CylinderGeometry(0.025, 0.034, 0.24, 12),
      metalMat
    );
    antStem.position.set(0, 0.7, 0);
    headGroup.add(antStem);

    const antTip = new THREE.Mesh(
      isMc ? new THREE.BoxGeometry(0.16, 0.16, 0.16) : new THREE.SphereGeometry(0.072, 16, 16),
      accentMat
    );
    antTip.position.set(0, 0.85, 0);
    headGroup.add(antTip);

    // Blinking Eyes
    const eyeGeo = isMc ? new THREE.BoxGeometry(0.15, 0.15, 0.06) : new THREE.SphereGeometry(0.078, 16, 16);
    const eyeZ = isMc ? 0.6 : 0.63;
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.21, 0.03, eyeZ);
    headGroup.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.21, 0.03, eyeZ);
    headGroup.add(rightEye);

    // Subtle cheeks only in Minecraft mode for clean single-color default avatar
    if (isMc) {
      const cheekMat = new THREE.MeshBasicMaterial({
        color: 0x55ffff,
        transparent: true,
        opacity: 0.45,
      });
      const cheekGeo = new THREE.BoxGeometry(0.12, 0.07, 0.04);
      const leftCheek = new THREE.Mesh(cheekGeo, cheekMat);
      leftCheek.position.set(-0.35, -0.11, 0.59);
      const rightCheek = new THREE.Mesh(cheekGeo, cheekMat);
      rightCheek.position.set(0.35, -0.11, 0.59);
      headGroup.add(leftCheek, rightCheek);
    }

    // Cute Big Happy Smile / Mouth
    if (isMc) {
      const smileGroup = new THREE.Group();
      const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.06, 0.05), eyeMat);
      const leftCorner = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.05), eyeMat);
      leftCorner.position.set(-0.17, 0.055, 0);
      const rightCorner = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.05), eyeMat);
      rightCorner.position.set(0.17, 0.055, 0);
      smileGroup.add(midBar, leftCorner, rightCorner);
      smileGroup.position.set(0, -0.18, 0.6);
      headGroup.add(smileGroup);
    } else {
      const smileMesh = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.028, 12, 28, Math.PI),
        eyeMat
      );
      smileMesh.rotation.z = Math.PI;
      smileMesh.position.set(0, -0.10, 0.63);
      headGroup.add(smileMesh);
    }

    // Tech Specs (3D Smart Glasses)
    const specsGroup = new THREE.Group();
    specsGroup.position.set(0, 0.04, isMc ? 0.66 : 0.69);
    headGroup.add(specsGroup);

    const frameGeo = new THREE.BoxGeometry(0.34, 0.22, 0.035);
    const leftLens = new THREE.Mesh(frameGeo, specsLensMat);
    leftLens.position.set(-0.22, 0, 0);
    specsGroup.add(leftLens);

    const rightLens = new THREE.Mesh(frameGeo, specsLensMat);
    rightLens.position.set(0.22, 0, 0);
    specsGroup.add(rightLens);

    const rimGeo = new THREE.EdgesGeometry(frameGeo);
    const rimMat = new THREE.LineBasicMaterial({ color: isMc ? 0x55ffff : 0x38bdf8 });
    const leftRim = new THREE.LineSegments(rimGeo, rimMat);
    leftRim.position.copy(leftLens.position);
    specsGroup.add(leftRim);

    const rightRim = new THREE.LineSegments(rimGeo, rimMat);
    rightRim.position.copy(rightLens.position);
    specsGroup.add(rightRim);

    const bridge = new THREE.Mesh(
      isMc ? new THREE.BoxGeometry(0.12, 0.05, 0.04) : new THREE.CylinderGeometry(0.022, 0.022, 0.12, 10),
      specsFrameMat
    );
    if (!isMc) bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.03, 0);
    specsGroup.add(bridge);

    // --- COMPACT TORSO + SMALL HANDS ---
    const bodyGeo = isMc ? new THREE.BoxGeometry(0.68, 0.64, 0.56) : new THREE.SphereGeometry(0.34, 24, 20);
    const bodyMesh = new THREE.Mesh(bodyGeo, shellMat);
    if (!isMc) {
      bodyMesh.scale.set(1.0, 1.08, 0.92);
    }
    bodyMesh.position.set(0, -0.26, 0);
    mascot.add(bodyMesh);

    const chestCore = isMc
      ? new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.06), accentMat)
      : null;
    if (chestCore) {
      chestCore.position.set(0, -0.23, 0.29);
      mascot.add(chestCore);
    }

    // Small Left Arm + Tiny Hand
    const leftArmGroup = new THREE.Group();
    leftArmGroup.position.set(-0.38, -0.18, 0);
    const armGeo = isMc ? new THREE.BoxGeometry(0.13, 0.26, 0.13) : new THREE.CylinderGeometry(0.062, 0.055, 0.26, 14);
    const handGeo = isMc ? new THREE.BoxGeometry(0.15, 0.15, 0.15) : new THREE.SphereGeometry(0.075, 16, 16);

    const leftArm = new THREE.Mesh(armGeo, shellMat);
    leftArm.position.set(0, -0.12, 0);
    const leftHand = new THREE.Mesh(handGeo, accentMat);
    leftHand.position.set(0, -0.26, 0);
    leftArmGroup.add(leftArm, leftHand);
    leftArmGroup.rotation.z = 0.28;
    mascot.add(leftArmGroup);

    // Small Right Arm + Tiny Waving Hand
    const rightArmGroup = new THREE.Group();
    rightArmGroup.position.set(0.38, -0.18, 0);
    const rightArm = new THREE.Mesh(armGeo, shellMat);
    rightArm.position.set(0, -0.12, 0);
    const rightHand = new THREE.Mesh(handGeo, accentMat);
    rightHand.position.set(0, -0.26, 0);
    rightArmGroup.add(rightArm, rightHand);
    rightArmGroup.rotation.z = -0.35;
    mascot.add(rightArmGroup);

    // --- BABY GENIE TAIL (No Legs) ---
    const genieTailGroup = new THREE.Group();
    genieTailGroup.position.set(0, -0.52, 0);
    mascot.add(genieTailGroup);

    if (isMc) {
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.36), genieWispMat);
      b1.position.set(0, -0.1, 0);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.22), genieWispMat);
      b2.position.set(0.05, -0.28, -0.02);
      const b3 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), accentMat);
      b3.position.set(0.1, -0.44, -0.04);
      genieTailGroup.add(b1, b2, b3);
    } else {
      const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 24), genieWispMat);
      tailCone.rotation.x = Math.PI;
      tailCone.position.set(0, -0.14, 0);
      const wispMid = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), genieWispMat);
      wispMid.position.set(0.04, -0.38, -0.02);
      const wispTip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 14), accentMat);
      wispTip.position.set(0.09, -0.52, -0.04);
      genieTailGroup.add(tailCone, wispMid, wispTip);
    }

    // Animation loop
    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      mascot.position.y = Math.sin(t * 2.4) * 0.1;

      const targetRotY = pointerRef.current.x * 0.45 + Math.sin(t * 1.1) * 0.08;
      const targetRotX = -pointerRef.current.y * 0.28;
      mascot.rotation.y += (targetRotY - mascot.rotation.y) * 0.08;
      mascot.rotation.x += (targetRotX - mascot.rotation.x) * 0.08;

      genieTailGroup.rotation.z = Math.sin(t * 3.0) * 0.14;
      genieTailGroup.rotation.x = Math.cos(t * 2.2) * 0.08;

      if (mood === 'wave' || mood === 'guide') {
        rightArmGroup.rotation.z = -2.25 + Math.sin(t * 5.2) * 0.28;
      } else {
        rightArmGroup.rotation.z = -0.3 + Math.sin(t * 2) * 0.08;
      }

      const blinkCycle = t % 4.0;
      const eyeScaleY = blinkCycle > 3.85 ? 0.12 : 1.0;
      leftEye.scale.y = eyeScaleY;
      rightEye.scale.y = eyeScaleY;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [dims.height, dims.width, mood, theme]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
      y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
    };
  };

  return (
    <div
      ref={mountRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        pointerRef.current = { x: 0, y: 0 };
      }}
      style={{ width: dims.width, height: dims.height }}
      className={`inline-flex items-center justify-center select-none cursor-pointer ${className}`}
      aria-label="Query Vault Three.js Baby Genie Assistant"
    />
  );
}
