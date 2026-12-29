// Created by Claude

const root = document.documentElement;
const header = document.querySelector("body > header");
const firstSection = document.getElementById("Introduction");
const banner = document.querySelector(".banner");
const bannerText = document.querySelector(".banner-text");
const bannerImage = document.getElementById("BannerImage");
const bannerButton = document.querySelector(".banner-button");
const getStartedSection = document.getElementById("Get-Started");
const sectionWrappers = Array.from(document.querySelectorAll(".story-stage"));
const sections = Array.from(document.querySelectorAll(".story-section"));
const sidePanel = document.querySelector(".story-visual");
const sideImages = Array.from(document.querySelectorAll(".story-visual-image"));

const MOBILE_MAX_WIDTH = 900;
const SNAP_DURATION_MS = 180;
const BAND_TOLERANCE_PX = 8;

let isSnapping = false;
let snapFrame = null;
let currentSection = -1;
let lastSnappedIndex = -1;
let lastScrollY = window.scrollY;

let navOffset = 0;
let sectionTops = [];

function measureSections() {

    const rootStyle = getComputedStyle(root);
    navOffset = parseFloat(rootStyle.getPropertyValue("--nav-offset")) * parseFloat(rootStyle.fontSize);
    sectionTops = sectionWrappers.map((stage) =>
        Math.max(0, window.scrollY + stage.getBoundingClientRect().top - navOffset)
    );
}

function matchSectionHeights() {

    sections.forEach((section) => { section.style.minHeight = ""; });
    sidePanel.style.height = "";

    if (window.innerWidth <= MOBILE_MAX_WIDTH) {
        return;
    }

    const tallest = Math.max(...sections.map((section) => section.getBoundingClientRect().height));
    sections.forEach((section) => { section.style.minHeight = `${tallest}px`; });
    sidePanel.style.height = `${tallest}px`;
}

function showSideImage(index) {
    const active = Math.max(0, index);
    sideImages.forEach((layer, i) => layer.classList.toggle("is-active", i === active));
}

function getSectionAtScroll(scrollY) {
    for (let i = sectionTops.length - 1; i >= 0; i -= 1) {
        if (scrollY >= sectionTops[i] - BAND_TOLERANCE_PX) {
            return i;
        }
    }
    return -1;
}

const stopScroll = (event) => event.preventDefault();

function disableScrolling() {
    window.addEventListener("wheel", stopScroll, { passive: false });
    window.addEventListener("touchmove", stopScroll, { passive: false });
}

function enableScrolling() {
    window.removeEventListener("wheel", stopScroll);
    window.removeEventListener("touchmove", stopScroll);
}

function endSnap(targetY, sectionIndex) {
    window.scrollTo(0, targetY);
    snapFrame = null;
    isSnapping = false;
    enableScrolling();
    currentSection = sectionIndex;
    lastScrollY = window.scrollY;
}

function snapScrollTo(targetY, sectionIndex) {

    showSideImage(sectionIndex);
    cancelAnimationFrame(snapFrame);

    const startY = window.scrollY;
    const distance = targetY - startY;

    if (Math.abs(distance) < 2) {
        endSnap(targetY, sectionIndex);
        return;
    }

    isSnapping = true;
    disableScrolling();
    const startTime = performance.now();

    function step(now) {
        const progress = Math.min((now - startTime) / SNAP_DURATION_MS, 1);

        const eased = progress < 0.5
            ? 4 * progress ** 3
            : 1 - (-2 * progress + 2) ** 3 / 2;

        window.scrollTo(0, startY + distance * eased);

        if (progress < 1) {
            snapFrame = requestAnimationFrame(step);
        } else {
            endSnap(targetY, sectionIndex);
        }
    }

    snapFrame = requestAnimationFrame(step);
}

function snapBetweenSections(scrollDirection, scrollY) {

    if (
        isSnapping ||
        window.innerWidth <= MOBILE_MAX_WIDTH ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
        return;
    }

    if (scrollDirection > 0) {
        for (let i = 0; i < sectionWrappers.length - 1; i += 1) {
            const stageRect = sectionWrappers[i].getBoundingClientRect();
            const sectionHeight = sectionWrappers[i].querySelector(".story-section").getBoundingClientRect().height;

            if (
                i > lastSnappedIndex &&
                stageRect.top < navOffset &&
                stageRect.bottom <= navOffset + sectionHeight &&
                stageRect.bottom > navOffset
            ) {
                lastSnappedIndex = i;
                snapScrollTo(sectionTops[i + 1], i + 1);
                return;
            }
        }
    }

    const sectionIndex = getSectionAtScroll(scrollY);

    if (scrollDirection < 0) {

        if (scrollY > 0 && scrollY < sectionTops[0]) {
            lastSnappedIndex = -1;
            snapScrollTo(0, -1);
            return;
        }

        if (sectionIndex < currentSection) {
            if (sectionIndex >= 0) {
                lastSnappedIndex = Math.min(lastSnappedIndex, sectionIndex - 1);
                snapScrollTo(sectionTops[sectionIndex], sectionIndex);
            }
            return;
        }
    }

    currentSection = sectionIndex;
}

bannerButton.addEventListener("click", (event) => {
    event.preventDefault();
    const targetStage = getStartedSection.closest(".story-stage");
    const stageIndex = sectionWrappers.indexOf(targetStage);
    lastSnappedIndex = Math.max(lastSnappedIndex, stageIndex - 1);
    snapScrollTo(sectionTops[stageIndex], stageIndex);
});

function updateHeader() {
    header.classList.toggle("nav-solid", firstSection.getBoundingClientRect().top <= header.offsetHeight);
}

function onScroll() {
    const scrollY = window.scrollY;
    const scrollDirection = scrollY - lastScrollY;
    lastScrollY = scrollY;

    updateHeader();
    bannerText.classList.toggle("is-hidden", banner.getBoundingClientRect().bottom <= 0);

    snapBetweenSections(scrollDirection, scrollY);

    if (!isSnapping) {
        showSideImage(getSectionAtScroll(scrollY));
    }

    const progress = Math.max(0, Math.min(1, scrollY / banner.offsetHeight));

    const blurPx = progress * 8;

    bannerImage.style.setProperty("--banner-scale", (1 + progress * 0.06).toFixed(4));
    bannerImage.style.setProperty("--banner-filter", blurPx > 0.01 ? `blur(${blurPx.toFixed(2)}px)` : "none");
    bannerImage.style.setProperty("--banner-opacity", Math.max(0.25, 1 - progress * 0.75).toFixed(4));
}

function remeasure() {
    matchSectionHeights();
    measureSections();
    onScroll();
}

window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", remeasure);

matchSectionHeights();
measureSections();
currentSection = getSectionAtScroll(window.scrollY);
onScroll();

document.fonts.ready.then(remeasure);
