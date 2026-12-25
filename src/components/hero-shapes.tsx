"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export function HeroShapes() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.z = 8.5;

    const resize = () => {
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };

    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    // Studio lighting for shiny emerald-green glass reflections
    scene.add(new THREE.AmbientLight(0xd9ffd0, 0.8));

    const keyLight = new THREE.DirectionalLight(0xc9ff8a, 3.2);
    keyLight.position.set(5, 6, 7);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x8be15b, 18, 22);
    rimLight.position.set(-4, -3, 5);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0x52ff88, 12, 20);
    fillLight.position.set(4, 3, 4);
    scene.add(fillLight);

    // Shared glass & glowing wireframe materials
    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#63d93b"),
      emissive: new THREE.Color("#1f5e16"),
      emissiveIntensity: 0.45,
      metalness: 0.12,
      roughness: 0.08,
      transmission: 0.65,
      thickness: 1.2,
      transparent: true,
      opacity: 0.42,
      reflectivity: 1,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      side: THREE.DoubleSide,
    });

    const edgeMaterial = new THREE.LineBasicMaterial({
      color: new THREE.Color("#c6ff91"),
      transparent: true,
      opacity: 0.92,
    });

    const coreMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#8be15b"),
      wireframe: true,
      transparent: true,
      opacity: 0.25,
    });

    // Left object: shiny glass 3D cube
    const cubeGroup = new THREE.Group();
    const cubeGeo = new THREE.BoxGeometry(1.55, 1.55, 1.55);
    cubeGroup.add(new THREE.Mesh(cubeGeo, glassMaterial));
    cubeGroup.add(new THREE.LineSegments(new THREE.EdgesGeometry(cubeGeo), edgeMaterial));
    const innerCube = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.75), coreMaterial);
    cubeGroup.add(innerCube);
    scene.add(cubeGroup);

    // Right object: shiny glass 4-sided 3D pyramid
    const pyramidGroup = new THREE.Group();
    const pyramidGeo = new THREE.ConeGeometry(1.22, 1.95, 4);
    pyramidGroup.add(new THREE.Mesh(pyramidGeo, glassMaterial));
    pyramidGroup.add(
      new THREE.LineSegments(new THREE.EdgesGeometry(pyramidGeo), edgeMaterial)
    );
    const innerPyramid = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.9, 4), coreMaterial);
    pyramidGroup.add(innerPyramid);
    scene.add(pyramidGroup);

    const pointer = { x: 0, y: 0 };
    let scrollY = 0;

    const placeObjects = () => {
      const mobile = window.innerWidth < 860;
      const spreadX = mobile ? 1.8 : 4.25;
      const cubeY = mobile ? -1.9 : -0.35;
      const pyramidY = mobile ? -1.6 : 0.2;
      const scale = mobile ? 0.62 : 0.96;

      cubeGroup.position.set(-spreadX, cubeY, -0.5);
      pyramidGroup.position.set(spreadX, pyramidY, -0.3);
      cubeGroup.scale.setScalar(scale);
      pyramidGroup.scale.setScalar(scale);
    };

    const onResize = () => {
      resize();
      placeObjects();
    };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onScroll = () => {
      scrollY = window.scrollY;
    };

    onResize();
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    const clock = new THREE.Clock();
    let frame = 0;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const animate = () => {
      const t = clock.getElapsedTime();
      const scrollRot = scrollY * 0.0028;

      if (!reducedMotion) {
        cubeGroup.rotation.x = t * 0.42 + scrollRot + pointer.y * 0.22;
        cubeGroup.rotation.y = t * 0.58 + scrollRot * 1.2 + pointer.x * 0.28;
        cubeGroup.position.y += Math.sin(t * 1.1) * 0.0018;
        innerCube.rotation.y = -t * 1.1;
        innerCube.rotation.x = -t * 0.8;

        pyramidGroup.rotation.y = -t * 0.55 - scrollRot * 1.15 + pointer.x * 0.25;
        pyramidGroup.rotation.x = 0.24 + Math.sin(t * 0.7) * 0.16 + pointer.y * 0.18;
        pyramidGroup.rotation.z = Math.cos(t * 0.45) * 0.15 + scrollRot * 0.4;
        pyramidGroup.position.y += Math.cos(t * 1.0) * 0.0018;
        innerPyramid.rotation.y = t * 1.25;
      } else {
        cubeGroup.rotation.set(0.45, 0.7, 0.15);
        pyramidGroup.rotation.set(0.25, 0.65, 0);
      }

      renderer.render(scene, camera);
      if (!reducedMotion) {
        frame = window.requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      cubeGeo.dispose();
      pyramidGeo.dispose();
      glassMaterial.dispose();
      edgeMaterial.dispose();
      coreMaterial.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="hero-3d-layer" aria-hidden="true" />;
}
