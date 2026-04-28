(function () {
  document.body.classList.add("js-enhanced");

  const yearNode = document.getElementById("year");
  if (yearNode) {
    yearNode.textContent = new Date().getFullYear();
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }

  const navbar = document.querySelector(".site-header");
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  const onScroll = () => {
    const elevated = window.scrollY > 12;
    navbar.classList.toggle("is-elevated", elevated);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const revealNodes = document.querySelectorAll(".reveal");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion) {
    revealNodes.forEach((node) => node.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.18 }
    );

    revealNodes.forEach((node) => revealObserver.observe(node));
  }

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = `#${entry.target.id}`;
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === id);
        });
      });
    },
    {
      rootMargin: "-40% 0px -45% 0px",
      threshold: 0,
    }
  );

  sections.forEach((section) => sectionObserver.observe(section));

  initScene({ reducedMotion });
})();

function initScene({ reducedMotion }) {
  const canvas = document.getElementById("scene-canvas");
  if (!canvas || typeof THREE === "undefined") return;

  const webglAvailable = (() => {
    try {
      const testCanvas = document.createElement("canvas");
      return !!(
        window.WebGLRenderingContext &&
        (testCanvas.getContext("webgl") || testCanvas.getContext("experimental-webgl"))
      );
    } catch (error) {
      return false;
    }
  })();

  if (!webglAvailable) {
    document.body.classList.add("no-webgl");
    canvas.style.display = "none";
    return;
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 12);

  const ambientLight = new THREE.AmbientLight(0xffffff, 1.55);
  scene.add(ambientLight);

  const keyLight = new THREE.PointLight(0xb66a2d, 10, 30, 2);
  keyLight.position.set(-5, 4, 8);
  scene.add(keyLight);

  const coolLight = new THREE.PointLight(0x285c63, 8, 24, 2);
  coolLight.position.set(5, -2, 7);
  scene.add(coolLight);

  const group = new THREE.Group();
  scene.add(group);

  const lineEntries = [];
  const rowCount = 16;
  const colCount = 32;

  for (let row = 0; row < rowCount; row += 1) {
    const positions = new Float32Array(colCount * 3);
    const base = new Float32Array(colCount * 3);
    const rowOffset = row - (rowCount - 1) / 2;

    for (let col = 0; col < colCount; col += 1) {
      const stride = col * 3;
      const colOffset = col - (colCount - 1) / 2;
      const x = colOffset * 0.56;
      const y = rowOffset * 0.42;
      const z = -5.8 + Math.abs(rowOffset) * -0.05;

      positions[stride] = x;
      positions[stride + 1] = y;
      positions[stride + 2] = z;

      base[stride] = x;
      base[stride + 1] = y;
      base[stride + 2] = z;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const material = new THREE.LineBasicMaterial({
      color: row % 2 === 0 ? 0x285c63 : 0xb66a2d,
      transparent: true,
      opacity: row % 2 === 0 ? 0.18 : 0.12,
    });

    const line = new THREE.Line(geometry, material);
    group.add(line);
    lineEntries.push({ line, positions, base, row });
  }

  const ringLoops = [];
  const ringMaterial = new THREE.LineBasicMaterial({
    color: 0x8a4c1f,
    transparent: true,
    opacity: 0.12,
  });

  [1.9, 2.85].forEach((radius, index) => {
    const points = [];
    const segments = 72;

    for (let i = 0; i < segments; i += 1) {
      const angle = (i / segments) * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.55, -6.8));
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const loop = new THREE.LineLoop(geometry, ringMaterial);
    loop.position.set(index === 0 ? -4.2 : 4.6, index === 0 ? 2.45 : -1.95, 0);
    group.add(loop);
    ringLoops.push(loop);
  });

  const particleCount = 180;
  const particlePositions = new Float32Array(particleCount * 3);

  for (let i = 0; i < particleCount; i += 1) {
    const stride = i * 3;
    particlePositions[stride] = (Math.random() - 0.5) * 24;
    particlePositions[stride + 1] = (Math.random() - 0.5) * 18;
    particlePositions[stride + 2] = (Math.random() - 0.5) * 12;
  }

  const particlesGeometry = new THREE.BufferGeometry();
  particlesGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));

  const particlesMaterial = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.055,
    transparent: true,
    opacity: 0.7,
  });

  const particles = new THREE.Points(particlesGeometry, particlesMaterial);
  scene.add(particles);

  const pointer = { x: 0, y: 0 };

  const handlePointer = (event) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -((event.clientY / window.innerHeight) * 2 - 1);
  };

  window.addEventListener("pointermove", handlePointer, { passive: true });

  const handleResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };

  window.addEventListener("resize", handleResize);

  const renderStatic = () => {
    renderer.render(scene, camera);
  };

  if (reducedMotion) {
    lineEntries.forEach(({ positions, base, line, row }) => {
      for (let col = 0; col < colCount; col += 1) {
        const stride = col * 3;
        positions[stride + 1] = base[stride + 1] + Math.sin(col * 0.34 + row * 0.42) * 0.12;
      }

      line.geometry.attributes.position.needsUpdate = true;
    });

    group.rotation.set(-0.08, 0.12, 0);
    particles.rotation.set(0, 0.08, 0);
    renderStatic();
    return;
  }

  const clock = new THREE.Clock();

  const animate = () => {
    const elapsed = clock.getElapsedTime();

    lineEntries.forEach(({ positions, base, line, row }) => {
      for (let col = 0; col < colCount; col += 1) {
        const stride = col * 3;
        const baseX = base[stride];
        const baseY = base[stride + 1];
        const wave = Math.sin(elapsed * 0.72 + baseX * 0.7 + row * 0.38) * 0.16;
        const drift = Math.cos(elapsed * 0.42 + row * 0.24 + col * 0.18) * 0.04;
        positions[stride + 1] = baseY + wave + drift + pointer.y * 0.08;
        positions[stride + 2] = base[stride + 2] + Math.cos(elapsed * 0.38 + baseX * 0.32) * 0.08;
      }

      line.geometry.attributes.position.needsUpdate = true;
    });

    ringLoops.forEach((loop, index) => {
      loop.rotation.z = elapsed * (index === 0 ? 0.08 : -0.06);
      loop.rotation.x = Math.sin(elapsed * 0.22 + index) * 0.08;
    });

    particles.rotation.y = elapsed * 0.015;
    particles.position.y = Math.sin(elapsed * 0.22) * 0.16;

    group.rotation.x += (pointer.y * 0.08 - group.rotation.x) * 0.03;
    group.rotation.y += (pointer.x * 0.12 - group.rotation.y) * 0.03;

    renderer.render(scene, camera);
    window.requestAnimationFrame(animate);
  };

  animate();
}
